import { MediaRowItem } from "#/components/media/media-row";
import { Skeleton } from "#/components/ui/skeleton";
import type { SearchableType } from "#/lib/media-types";
import { cn } from "#/lib/utils";

/** How many cards stand in for a row or a first page: enough to fill a wide screen. */
const ROW_SIZE = 10;
const GRID_SIZE = 24;

/**
 * A MediaPoster still loading, with the same box: square for an audiobook, portrait for a
 * book, and on touch screens the caption lines and the button under the cover. What arrives takes its
 * place without moving the page.
 */
export function PosterSkeleton({ type }: { type: SearchableType }) {
  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      <Skeleton
        className={cn("w-full rounded-none", type === "ebook" ? "aspect-2/3" : "aspect-square")}
      />
      <div className="flex flex-col gap-0.5 p-2 [@media(hover:hover)]:hidden">
        <div className="flex min-h-[2lh] flex-col justify-center gap-1.5 text-sm leading-tight">
          <Skeleton className="h-2.5 w-11/12" />
          <Skeleton className="h-2.5 w-2/3" />
        </div>
        <div className="flex min-h-lh items-center text-xs">
          <Skeleton className="h-2 w-1/2" />
        </div>
        {/* The Request button, or the status in its place. */}
        <Skeleton className="mt-1.5 h-7 w-full rounded-lg" />
      </div>
    </div>
  );
}

/** The cards of a MediaRow while its titles load (inside the row, under its real heading). */
export function PosterRowSkeleton({ type }: { type: SearchableType }) {
  return Array.from({ length: ROW_SIZE }, (_, i) => (
    <MediaRowItem key={i}>
      <PosterSkeleton type={type} />
    </MediaRowItem>
  ));
}

/** The first page of a grid of titles while it loads: give it the grid's own column classes. */
export function PosterGridSkeleton({
  type,
  className,
}: {
  type: SearchableType;
  className: string;
}) {
  return (
    <ul className={className} aria-hidden>
      {Array.from({ length: GRID_SIZE }, (_, i) => (
        <li key={i}>
          <PosterSkeleton type={type} />
        </li>
      ))}
    </ul>
  );
}

/** A whole row not known yet (Discover before its layout answers): heading and cards. */
export function MediaRowSkeleton({ children }: { children: React.ReactNode }) {
  return (
    // Same spacing as MediaRow, so the real rows land where these were.
    <div className="flex flex-col gap-3" aria-hidden>
      <div className="flex h-7 items-center">
        <Skeleton className="h-5 w-56 max-w-2/3" />
      </div>
      <ul className="-mx-3 flex gap-4 overflow-hidden px-3 py-3">{children}</ul>
    </div>
  );
}

/** The wide cards of a genre row while they load. */
export function GenreRowSkeleton() {
  return <WideRowSkeleton className="h-32" />;
}

/** The wide cards of the recent requests while they load (a request card's height). */
export function RequestRowSkeleton() {
  return <WideRowSkeleton className="h-44.5" />;
}

function WideRowSkeleton({ className }: { className: string }) {
  return Array.from({ length: 5 }, (_, i) => (
    <MediaRowItem key={i} wide>
      <Skeleton className={cn("w-full rounded-xl", className)} />
    </MediaRowItem>
  ));
}
