import { ChevronLeftIcon, ChevronRightIcon } from "#/components/icons";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";

import { Button } from "#/components/ui/button";
import { m } from "#/paraglide/messages.js";

/** The "See all" link next to a row's title (pass it as `action`). */
export const rowLinkClass =
  "flex shrink-0 items-center gap-1 rounded-sm whitespace-nowrap text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring";

/**
 * A titled horizontal row of cards (Seerr's Discover rows). Scrolls with the
 * buttons, a trackpad or the keyboard (cards are links, Tab moves along).
 */
export function MediaRow({
  title,
  action,
  children,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  const listRef = useRef<HTMLUListElement>(null);
  const headingId = useId();
  // The arrows only make sense when there is more than fits (two covers don't scroll).
  const [scrollable, setScrollable] = useState(false);
  useEffect(() => {
    const list = listRef.current;
    if (!list) return undefined;
    const measure = () => setScrollable(list.scrollWidth > list.clientWidth + 1);
    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(list);
    // Cards arrive after the row (queries): its own size doesn't change then.
    const mutation = new MutationObserver(measure);
    mutation.observe(list, { childList: true });
    return () => {
      resize.disconnect();
      mutation.disconnect();
    };
  }, []);
  const scroll = (direction: 1 | -1) =>
    listRef.current?.scrollBy({
      left: direction * listRef.current.clientWidth * 0.9,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <h2 id={headingId} className="text-xl font-semibold text-balance">
            {title}
          </h2>
          {action}
        </div>
        <div className={scrollable ? "hidden gap-1 sm:flex" : "hidden"}>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={m.row_previous()}
            onPress={() => scroll(-1)}
          >
            <ChevronLeftIcon />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={m.row_next()}
            onPress={() => scroll(1)}
          >
            <ChevronRightIcon />
          </Button>
        </div>
      </div>
      {/* A scrolling row clips on every side: the padding leaves room for a card that
          grows on hover, the negative margin keeps the cards aligned with the title. */}
      <ul
        ref={listRef}
        className="-mx-3 flex scroll-px-3 snap-x snap-mandatory gap-4 overflow-x-auto px-3 py-3 scrollbar-thin"
      >
        {children}
      </ul>
    </section>
  );
}

/** One item of a MediaRow, at a fixed card width. */
export function MediaRowItem({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  return (
    <li className={`shrink-0 snap-start ${wide ? "w-80 sm:w-96" : "w-36 sm:w-44"}`}>{children}</li>
  );
}
