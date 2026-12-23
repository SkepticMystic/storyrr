import { useRouteContext } from "@tanstack/react-router";

/**
 * Widest a cover is drawn (176 CSS px) on a 2× screen, with some margin. One width
 * everywhere, so a cover seen in a list is already in the browser's cache on its page.
 */
const COVER_WIDTH = 400;

/**
 * The same cover, no wider than needed: providers hand out print-size files (Hardcover's
 * reach 1700 px and 700 KB for a card drawn 160 px wide), which is most of a page's weight
 * on a slow connection. Unknown hosts and shapes are returned as they are.
 */
export function sizedCoverUrl(src: string, width: number = COVER_WIDTH): string {
  let url: URL;
  try {
    url = new URL(src);
  } catch {
    return src;
  }
  // Hardcover's own image service, the one its website uses (not in its API docs; checked
  // live on 2026-12-22: width alone keeps the proportions, WebP out). A cover that fails
  // to load this way is asked again at its original address (see Cover).
  if (url.hostname === "assets.hardcover.app")
    return `https://img.hardcover.app/enlarge?url=${encodeURIComponent(src)}&width=${width}&type=webp`;
  // Amazon encodes the size in the file name: "…._SL500_.jpg" is 500 px on its longest side.
  if (url.hostname === "m.media-amazon.com" || url.hostname === "images-na.ssl-images-amazon.com")
    return src.replace(/\._SL\d+_\./, `._SL${width}_.`);
  return src;
}

/**
 * A cover URL: through Storyrr's image cache when it's on (Settings → Network; the cache
 * keeps the provider's file), otherwise straight from the provider at the size drawn.
 */
export function useImageUrl(): (src: string | null | undefined) => string | undefined {
  const { authState } = useRouteContext({ from: "__root__" });
  return (src) => {
    if (!src) return undefined;
    return authState.imageCache ? `/api/images?url=${encodeURIComponent(src)}` : sizedCoverUrl(src);
  };
}
