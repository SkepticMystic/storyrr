import { Link } from "@tanstack/react-router";
import {
  BanIcon,
  CheckIcon,
  ClockIcon,
  LanguagesIcon,
  LoaderIcon,
  MinusIcon,
} from "#/components/icons";

import { useRef } from "react";
import { useFocusable } from "react-aria";
import { TooltipTrigger } from "react-aria-components";

import { Cover } from "#/components/media/cover";
import { Tooltip } from "#/components/ui/tooltip";
import { formatList, yearOf } from "#/lib/format";
import { FORMAT_BADGE, type SearchableType } from "#/lib/media-types";
import type { MediaAvailability } from "#/lib/request-status";
import { cn } from "#/lib/utils";
import { m } from "#/paraglide/messages.js";

const typeLabels: Record<SearchableType, () => string> = {
  audiobook: m.media_type_audiobook,
  ebook: m.media_type_ebook,
};

const statusLabels: Record<Exclude<PosterAvailability, "none">, () => string> = {
  available: m.availability_available,
  partial: m.series_partially_available,
  requested: m.availability_requested,
  processing: m.availability_processing,
  blocked: m.availability_blocked,
};

/** A title's status, or a series' where only some volumes are in the library. */
export type PosterAvailability = MediaAvailability | "partial";

/** Seerr-like corner icon for a title's status (or a language Chaptarr would refuse). */
function StatusIcon({
  availability,
  refused,
}: {
  availability: PosterAvailability;
  refused: boolean;
}) {
  let icon: React.ReactNode = null;
  let label: string | null = null;
  let tone = "bg-secondary text-secondary-foreground";
  if (availability === "available") {
    icon = <CheckIcon />;
    tone = "bg-primary text-primary-foreground";
  } else if (availability === "partial") {
    // Seerr's partly available show: the available color, a minus instead of the check.
    icon = <MinusIcon />;
    tone = "bg-primary text-primary-foreground";
  } else if (availability === "requested") icon = <ClockIcon />;
  else if (availability === "processing") icon = <LoaderIcon />;
  else if (availability === "blocked") {
    icon = <BanIcon />;
    tone = "bg-destructive text-white";
  } else if (refused) {
    icon = <LanguagesIcon />;
    label = m.media_language_refused_short();
  }
  if (!icon) return null;
  label ??= availability === "none" ? null : statusLabels[availability]();
  return (
    <StatusBadge label={label} tone={tone}>
      {icon}
    </StatusBadge>
  );
}

/**
 * The status disc and its tooltip, opened by the pointer alone. The card's link holds
 * the disc, so it is no tab stop of its own (`excludeFromTabOrder`): the link's name
 * already carries the label for keyboard and screen reader users.
 */
function StatusBadge({
  label,
  tone,
  children,
}: {
  label: string | null;
  tone: string;
  children: React.ReactNode;
}) {
  if (!label) return <StatusDisc tone={tone}>{children}</StatusDisc>;
  return (
    <TooltipTrigger delay={200} closeDelay={0}>
      <StatusDisc label={label} tone={tone}>
        {children}
      </StatusDisc>
      <Tooltip className="data-exiting:duration-100">{label}</Tooltip>
    </TooltipTrigger>
  );
}

/**
 * Takes the tooltip's hover and ref through `useFocusable`, the hook under React Aria's
 * `<Focusable>`. The component itself logged "child must be focusable" in development
 * each time a card rendered under an open dialog: the page is inert then, and its
 * check reads that as "not focusable".
 */
function StatusDisc({
  label,
  tone,
  children,
}: {
  label?: string;
  tone: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const { focusableProps } = useFocusable({ excludeFromTabOrder: true }, ref);
  return (
    <span
      {...focusableProps}
      ref={ref}
      // An icon in a disc, named as one image: there is no <img> to use, and React
      // Aria's tooltip needs a role its description is announced on.
      // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role
      role="img"
      aria-label={label}
      className={cn(
        "flex size-6 items-center justify-center rounded-full shadow-md outline-none [&_svg]:size-3.5",
        tone,
      )}
    >
      {children}
    </span>
  );
}

export type PosterItem = {
  externalId: string;
  title: string;
  authors: readonly string[];
  narrators?: readonly string[];
  releaseDate?: string;
  coverUrl?: string | null;
};

/**
 * Seerr-like poster card: the cover with its type and status, the details on
 * hover or keyboard focus, and an optional action (Request) at the bottom. The
 * whole card links to the title's page.
 */
export function MediaPoster({
  type,
  item,
  availability,
  refused = false,
  action,
  touchAction,
  series,
}: {
  type: SearchableType;
  item: PosterItem;
  /** A series card: links to the series page, with its volume count (when known) in place of the year. */
  series?: { booksCount?: number };
  availability: PosterAvailability;
  /** Chaptarr's language profile would filter it out. */
  refused?: boolean;
  /** Shown at the bottom of the hover panel (e.g. the Request button). */
  action?: React.ReactNode;
  /**
   * Touch screens have no hover panel: the button (Request) sits under the author
   * instead. `null` keeps its place, with the status in words, so the cards of a row
   * stay the same height; left out, the card has no such line.
   */
  touchAction?: React.ReactNode;
}) {
  const year = yearOf(item.releaseDate);
  return (
    <article className="group relative overflow-hidden rounded-xl border bg-card shadow-sm ring-primary/70 transition duration-200 focus-within:ring-2 hover:scale-[1.03] hover:ring-2 motion-reduce:transition-none motion-reduce:hover:scale-100">
      <div className="relative">
        <Cover
          src={item.coverUrl}
          type={type}
          className="rounded-none"
          // No cover: the title stands in for it. With a pointer it gives way to the panel below.
          fallback={
            <span
              aria-hidden
              className="line-clamp-3 px-2 text-center text-xs font-medium text-muted-foreground transition-opacity group-focus-within:opacity-0 [@media(hover:hover)]:group-hover:opacity-0 [@media(hover:none)]:hidden"
            >
              {item.title}
            </span>
          }
        />
        {/* Why it can't be requested, in words: without hover the icon's tooltip never shows.
            The icon above already says it to screen readers. */}
        {refused ? (
          <p
            aria-hidden
            className="absolute inset-x-0 bottom-0 border-b bg-card px-2 py-1 text-[0.7rem] leading-tight text-muted-foreground [@media(hover:hover)]:hidden"
          >
            {m.media_language_refused_short()}
          </p>
        ) : null}
      </div>
      {/* Touch screens have no hover, so the panel below never shows: the title and
          author sit under the cover instead. Two lines kept for the title, so the
          cards of a row stay the same height. */}
      <div className="flex flex-col gap-0.5 p-2 [@media(hover:hover)]:hidden">
        {/* The link below already names the card. */}
        <span aria-hidden className="line-clamp-2 min-h-[2lh] text-sm leading-tight font-medium">
          {item.title}
        </span>
        <span className="line-clamp-1 min-h-[lh] text-xs text-muted-foreground">
          {formatList(item.authors)}
        </span>
        {touchAction === undefined ? null : (
          // Above the card's link, which covers the whole card.
          <div className="relative z-10 mt-1.5 flex h-7 items-center">
            {touchAction ??
              (availability === "none" ? null : (
                // The icon on the cover already says it to screen readers.
                <span aria-hidden className="line-clamp-1 text-xs text-muted-foreground">
                  {statusLabels[availability]()}
                </span>
              ))}
          </div>
        )}
      </div>
      <Link
        to={series ? "/series/$type/$id" : "/media/$type/$id"}
        params={{ type, id: item.externalId }}
        className="absolute inset-0 outline-none"
      >
        <span className="sr-only">{item.title}</span>
        {/* Inside the link, so the pointer reaches the icon's tooltip and a click on it
            still opens the page; z-10 keeps it on top of the panel below, like Seerr's. */}
        <span className="absolute top-2 right-2 z-10">
          <StatusIcon availability={availability} refused={refused} />
        </span>
      </Link>
      <div className="pointer-events-none absolute inset-0 flex flex-col justify-end gap-1 bg-linear-to-t from-background via-background/85 to-background/20 p-3 opacity-0 transition-opacity duration-200 group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:none)]:hidden">
        {series?.booksCount ? (
          <span className="text-xs font-medium">
            {m.collection_count({ count: series.booksCount })}
          </span>
        ) : !series && year ? (
          <span className="text-xs font-medium">{year}</span>
        ) : null}
        <h3 className="line-clamp-3 leading-tight font-semibold">{item.title}</h3>
        {item.authors.length > 0 ? (
          <p className="line-clamp-1 text-xs text-muted-foreground">{formatList(item.authors)}</p>
        ) : null}
        {item.narrators && item.narrators.length > 0 ? (
          <p className="line-clamp-1 text-xs text-muted-foreground">
            {m.media_narrated_by({ narrators: formatList(item.narrators) })}
          </p>
        ) : null}
        {/* Touch screens have no hover: the panel stays hidden, so its button must not
            catch taps meant for the card (theirs is `touchAction`, under the author). */}
        {action ? (
          <div className="pointer-events-auto relative hidden pt-2 [@media(hover:hover)]:block">
            {action}
          </div>
        ) : null}
      </div>
      {/* After the panel, so it stays on top of it like Seerr's. */}
      <span
        className={cn(
          "pointer-events-none absolute top-2 left-2 rounded-full px-2 py-0.5 text-[0.65rem] font-semibold tracking-wide uppercase shadow-md",
          FORMAT_BADGE[type],
        )}
      >
        {series ? m.collection_series() : typeLabels[type]()}
      </span>
    </article>
  );
}
