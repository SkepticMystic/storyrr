import { useState } from "react";

import { useImageUrl } from "#/lib/images";
import { cn } from "#/lib/utils";

/** Square cover art; Storyrr's mark, greyed, when the provider has none or it fails to load (like Seerr). */
export function Cover({
  src,
  type = "audiobook",
  className,
  fallback,
}: {
  src?: string | null;
  type?: "audiobook" | "ebook";
  className?: string;
  /** Shown under the mark when there is no cover (e.g. the title, so a card is never anonymous). */
  fallback?: React.ReactNode;
}) {
  const imageUrl = useImageUrl();
  // The addresses of this cover that didn't load: first the resized one, then the provider's
  // own. Through Storyrr's image cache there is one address only: the browser never goes to
  // the provider behind its back.
  const [failed, setFailed] = useState<readonly string[]>([]);
  const first = imageUrl(src);
  const candidates =
    !src || !first ? [] : first.startsWith("/api/images") || first === src ? [first] : [first, src];
  const shown = candidates.find((url) => !failed.includes(url));
  return (
    // Audiobook covers are square, book covers portrait.
    <div
      className={cn(
        type === "ebook" ? "aspect-2/3" : "aspect-square",
        "overflow-hidden rounded-lg bg-muted",
        className,
      )}
    >
      {shown ? (
        <img
          src={shown}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => setFailed((urls) => [...urls, shown])}
          className="size-full object-cover"
        />
      ) : (
        <div className="flex size-full flex-col items-center justify-center gap-2">
          {/* The mark as a mask: one flat tone whatever the theme. */}
          <div className="aspect-108/91 w-2/5 bg-muted-foreground/25 mask-[url(/logo-mark.svg)] mask-contain mask-center mask-no-repeat" />
          {fallback}
        </div>
      )}
    </div>
  );
}
