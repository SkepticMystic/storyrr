import "@tanstack/react-start/server-only";
import { and, eq } from "drizzle-orm";
import * as v from "valibot";

import { isLanguageAccepted } from "#/lib/languages";
import { isSearchableType } from "#/lib/media-types";
import { encodeRequestError, type RequestError } from "#/lib/request-errors";
import type { RequestStatus } from "#/lib/requests";
import type { AppDatabase } from "#/server/db/client";
import { media, request } from "#/server/db/schema";
import { formatDefaults } from "#/server/settings/definitions";
import type { ServiceError } from "#/server/services/result";
import { chaptarrProviderId, mediaSources, SENT_PROVIDER_ID } from "#/server/sources";

import { OWNED_AT_SUBMIT } from "./availability";
import type { SettingsStore } from "#/server/settings/store";
import type { Services } from "#/server/services/factory";
import { submitBook } from "#/server/services/chaptarr/client";

import { getLanguagePolicy } from "./language-policy";
import { upsertMedia } from "./queries";
import { transitionRequest } from "./transitions";

export type SubmitDeps = {
  db: AppDatabase;
  services: Services;
  settings: SettingsStore;
};

// One process: this set is enough to keep the job and an approval from
// submitting the same request twice at the same time.
const inFlight = new Set<string>();

/**
 * Hands an approved request to its backend and records the outcome
 * (`submitted` with backend ids, or `failed` with the reason).
 */
export async function submitRequest(
  deps: SubmitDeps,
  requestId: string,
): Promise<RequestStatus | "skipped"> {
  if (inFlight.has(requestId)) return "skipped";
  inFlight.add(requestId);
  try {
    return await submit(deps, requestId);
  } finally {
    inFlight.delete(requestId);
  }
}

/** The request's new status, or "skipped" when it wasn't (or no longer) approved. */
async function submit(
  { db, services, settings }: SubmitDeps,
  requestId: string,
): Promise<RequestStatus | "skipped"> {
  const row = db
    .select({ request, media })
    .from(request)
    .innerJoin(media, eq(media.id, request.mediaId))
    .where(eq(request.id, requestId))
    .get();
  if (!row || row.request.status !== "approved") return "skipped";

  const failWith = (error: RequestError) =>
    transitionRequest(db, requestId, {
      to: "failed",
      actor: "system",
      message: encodeRequestError(error),
    });

  const { target, format, qualityProfileId } = row.request;

  const chaptarr = await services.chaptarr();
  if (!chaptarr) return failWith({ code: "not_configured", service: "chaptarr" });
  // Same check as when requesting: Chaptarr would wait forever for a work its profile filters out.
  const refused = await refusedLanguages({ services, settings }, format, row.media.metadata);
  if (refused) return failWith({ code: "language_not_accepted", languages: refused });

  const providerId = await currentProviderId(services, row.media);
  if (!providerId) return failWith({ code: "unsupported" });
  const defaults = await settings.get(formatDefaults[format]);
  if (!defaults) return failWith({ code: "defaults_missing", format });

  const result = await submitBook(chaptarr, {
    providerId,
    media: format,
    rootFolderPath: target.rootFolderPath,
    qualityProfileId: qualityProfileId ?? defaults.qualityProfileId,
    metadataProfileId: defaults.metadataProfileId,
  });
  if (!result.ok) {
    const error: RequestError = { code: "service", service: "chaptarr", ...result.error };
    // Chaptarr is restarting or busy: stay approved, the job tries again in a few minutes.
    // (A timeout is not in that case: Chaptarr may have taken the request.)
    if (isTemporarilyDown(result.error) && !waitedTooLong(row.request)) {
      noteWaiting(db, row.request, row.media.title, error);
      return "approved";
    }
    return failWith(error);
  }

  // Was the title already in a library (by title alone)? Then that match can't
  // tell when this request is fulfilled: only Chaptarr's file or an exact ID can.
  const source = isSearchableType(format) ? mediaSources[format] : null;
  const ownedBefore =
    source !== null &&
    source.owned(db, [row.media]).has(row.media.externalId) &&
    !source.owned(db, [row.media], { exact: true }).has(row.media.externalId);
  return transitionRequest(db, requestId, {
    to: "submitted",
    actor: "system",
    backendRef: {
      ...(result.value.state === "added"
        ? { chaptarrBookId: result.value.bookId, chaptarrForeignBookId: result.value.foreignBookId }
        : {
            ...(result.value.pendingId === undefined
              ? {}
              : { chaptarrPendingId: result.value.pendingId }),
            chaptarrForeignBookId: result.value.foreignBookId,
          }),
      [SENT_PROVIDER_ID]: providerId,
      ...(ownedBefore ? { [OWNED_AT_SUBMIT]: 1 } : {}),
    },
  });
}

/** Chaptarr can't be reached or says to come back later: worth another try, unlike a refusal. */
/**
 * The provider ID to send. Hardcover merges duplicate entries, and Chaptarr only
 * knows the one kept: a book merged since it was stored is sent under that one.
 * Best effort: when Hardcover can't say, the stored ID is sent as it is.
 */
async function currentProviderId(
  services: Services,
  stored: { source: string; externalId: string },
): Promise<string | null> {
  if (stored.source !== "hardcover") return chaptarrProviderId(stored.source, stored.externalId);
  const canonical = await (await services.hardcover())?.canonicalId(stored.externalId);
  return chaptarrProviderId("hardcover", canonical?.ok ? canonical.value : stored.externalId);
}

function isTemporarilyDown(error: ServiceError): boolean {
  return (
    error.kind === "retryable" &&
    (error.network === "unreachable" || [429, 502, 503, 504].includes(error.status ?? 0))
  );
}

/** How long a request waits for a Chaptarr that keeps saying "later" before it fails. */
export const SUBMIT_GIVE_UP_MS = 24 * 60 * 60 * 1000;

type WaitingRequest = { id: string; lastError: string | null; updatedAt: Date };

/** Whether Chaptarr has been putting this request off for too long (since `noteWaiting` first wrote). */
const waitedTooLong = (row: WaitingRequest) =>
  row.lastError !== null && Date.now() - row.updatedAt.getTime() >= SUBMIT_GIVE_UP_MS;

/**
 * Keeps why an approved request isn't sent yet, for its line in Requests and
 * the server log. Written when the reason changes, not at every attempt, and
 * `updatedAt` stays at the first failed attempt: the wait is counted from it.
 */
function noteWaiting(db: AppDatabase, row: WaitingRequest, title: string, error: RequestError) {
  const reason = encodeRequestError(error);
  if (row.lastError === reason) return;
  db.update(request)
    .set({ lastError: reason, ...(row.lastError === null ? {} : { updatedAt: row.updatedAt }) })
    .where(eq(request.id, row.id))
    .run();
  console.warn(
    `Request for "${title}" not sent yet, trying again every few minutes: ${"message" in error ? error.message : error.code}`,
  );
}

/** Submits every approved request (job safety net for approvals whose submission didn't run). */
export async function submitApproved(deps: SubmitDeps): Promise<number> {
  const approved = deps.db
    .select({ id: request.id })
    .from(request)
    .where(eq(request.status, "approved"))
    .all();
  for (const { id } of approved) {
    try {
      await submitRequest(deps, id);
    } catch (error) {
      // One request (deleted or changed meanwhile, a setting that can't be read)
      // must not keep the others from being sent.
      console.error(`Could not submit request ${id}:`, error);
    }
  }
  return approved.length;
}

const StoredLanguagesSchema = v.object({ languages: v.array(v.nullable(v.string())) });

/**
 * The languages Chaptarr accepts, if it would refuse this work (all of its
 * languages filtered out by the format's metadata profile); null otherwise or
 * when it can't tell.
 */
async function refusedLanguages(
  deps: Pick<SubmitDeps, "services" | "settings">,
  format: string,
  metadata: unknown,
): Promise<string[] | null> {
  if (!isSearchableType(format)) return null;
  const stored = v.safeParse(StoredLanguagesSchema, metadata);
  if (!stored.success) return null;
  const policy = await getLanguagePolicy(deps, format);
  return policy && isLanguageAccepted(policy, stored.output.languages) === false
    ? policy.allowed
    : null;
}

/**
 * Fails submitted requests Chaptarr only queued (no book yet) when their
 * language will never pass its metadata profile: Chaptarr would retry them
 * forever. Run by the library sync job.
 */
export async function failStuckRequests(deps: SubmitDeps): Promise<string[]> {
  const rows = deps.db
    .select({
      id: request.id,
      format: request.format,
      backendRef: request.backendRef,
      metadata: media.metadata,
      source: media.source,
      externalId: media.externalId,
    })
    .from(request)
    .innerJoin(media, eq(media.id, request.mediaId))
    .where(and(eq(request.status, "submitted")))
    .all();
  const failed: string[] = [];
  for (const row of rows) {
    if (row.backendRef?.chaptarrBookId !== undefined) continue;
    const refused = await refusedLanguages(deps, row.format, await withLanguages(deps, row));
    if (!refused) continue;
    transitionRequest(deps.db, row.id, {
      to: "failed",
      actor: "system",
      message: encodeRequestError({ code: "language_not_accepted", languages: refused }),
    });
    failed.push(row.id);
  }
  return failed;
}

/**
 * The stored metadata, refreshed from the provider when it predates language
 * tracking (requests made before Storyrr stored languages).
 */
async function withLanguages(
  { db, services }: Pick<SubmitDeps, "db" | "services">,
  row: { format: string; source: string; externalId: string; metadata: unknown },
): Promise<unknown> {
  if (v.is(StoredLanguagesSchema, row.metadata) || !isSearchableType(row.format))
    return row.metadata;
  const source = mediaSources[row.format];
  if (source.source !== row.source) return row.metadata;
  const details = await source.getDetails(services, row.externalId);
  if (!details.ok) return row.metadata;
  upsertMedia(db, details.value);
  return { ...details.value };
}
