import { m } from "#/paraglide/messages.js";

/** What browsers say when a request never reached the server (Chrome, Safari, Firefox). */
const FETCH_FAILURE = /failed to fetch|load failed|networkerror/iu;

/**
 * What to tell the reader when a query fails. Server functions answer with
 * translated messages; a request that never reached the server throws the
 * browser's own TypeError ("Failed to fetch", "Load failed"…), in English. Any other
 * TypeError is a bug of ours, not the network: it gets the generic message.
 */
export function loadErrorMessage(
  error: unknown,
  online: boolean = globalThis.navigator?.onLine ?? true,
): string {
  if (error instanceof TypeError)
    return !online || FETCH_FAILURE.test(error.message) ? m.error_network() : m.error_generic();
  return (error instanceof Error && error.message) || m.error_generic();
}
