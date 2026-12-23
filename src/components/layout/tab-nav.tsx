import { useRouterState } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";

import { ChevronLeftIcon, ChevronRightIcon } from "#/components/icons";
import { Button } from "#/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "#/components/ui/tabs";
import { cn } from "#/lib/utils";

export type Tab = { to: string; label: () => string };

/** The underline's slide (its `duration-200`), plus the two frames it waits before leaving. */
const SLIDE_MS = 250;

/** Which sides of the bar hide more tabs: they fade out there. */
type Fade = "none" | "start" | "end" | "both";
const FADE: Record<Fade, string> = {
  none: "",
  start:
    "mask-[linear-gradient(to_right,transparent,black_2rem)] pointer-fine:mask-[linear-gradient(to_right,transparent_1.25rem,black_3.5rem)]",
  end: "mask-[linear-gradient(to_left,transparent,black_2rem)] pointer-fine:mask-[linear-gradient(to_left,transparent_1.25rem,black_3.5rem)]",
  both: "mask-[linear-gradient(to_right,transparent,black_2rem,black_calc(100%-2rem),transparent)] pointer-fine:mask-[linear-gradient(to_right,transparent_1.25rem,black_3.5rem,black_calc(100%-3.5rem),transparent_calc(100%-1.25rem))]",
};
/** Room kept at each end of the bar for its fade and arrow: a tab there counts as hidden. */
const EDGE = 56;

/**
 * Tabs (line by default) where each tab is a route (React Aria follows the links through the
 * router); the current route's page is the selected tab's panel. Always one line: where
 * they don't fit, whatever the screen, the bar scrolls sideways (under the finger, with
 * the mouse wheel, or with the arrows that show at its faded ends), with the current tab
 * brought into view.
 */
export function TabNav({
  label,
  tabs,
  variant = "line",
  children,
}: {
  label: string;
  tabs: readonly Tab[];
  /** "default": pill tabs, for a bar nested under line tabs (Settings → Notifications' agents). */
  variant?: "line" | "default";
  children: React.ReactNode;
}) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const selected = tabs.find((tab) => pathname === tab.to || pathname.startsWith(`${tab.to}/`));
  const scroller = useRef<HTMLDivElement>(null);
  const [fade, setFade] = useState<Fade>("none");

  useEffect(() => {
    const element = scroller.current;
    if (!element) return undefined;
    const update = () => {
      const start = element.scrollLeft > 1;
      const end = element.scrollLeft + element.clientWidth < element.scrollWidth - 1;
      setFade(start && end ? "both" : start ? "start" : end ? "end" : "none");
    };
    update();
    element.addEventListener("scroll", update, { passive: true });
    // A mouse wheel only turns one way: over a bar with hidden tabs it scrolls the tabs,
    // and never the page (reaching the end and seeing the page leave was a surprise).
    // Trackpads already scroll sideways.
    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
      const room = element.scrollWidth - element.clientWidth;
      if (room <= 0) return;
      event.preventDefault();
      element.scrollLeft = Math.max(0, Math.min(room, element.scrollLeft + event.deltaY));
    };
    element.addEventListener("wheel", onWheel, { passive: false });
    // A narrower window can leave the selected tab outside the bar: bring it back.
    const observer = new ResizeObserver(() => {
      reveal(element, "nearest", false);
      update();
    });
    observer.observe(element);
    return () => {
      element.removeEventListener("scroll", update);
      element.removeEventListener("wheel", onWheel);
      observer.disconnect();
    };
  }, []);

  const current = selected?.to;
  // While the router leaves these pages, no tab matches for an instant: the last one stays
  // selected until the bar is gone (a selection that vanishes makes React Aria warn that the
  // tabs changed from controlled to uncontrolled).
  const [kept, setKept] = useState(current);
  if (current !== undefined && current !== kept) setKept(current);

  // The underline of line tabs: one mark for the whole bar, moved under the selected tab.
  // Only its transform changes, so it keeps sliding while the page below is being built.
  const track = useRef<HTMLDivElement>(null);
  const line = useRef<HTMLDivElement>(null);
  const placed = useRef(false);
  const slidUntil = useRef(0);
  const leaving = useRef(false);
  const place = useCallback((slide: boolean) => {
    const mark = line.current;
    const tab = track.current?.querySelector<HTMLElement>("[data-selected]");
    if (!mark || !track.current || !tab) return;
    const origin = track.current.getBoundingClientRect();
    const box = tab.getBoundingClientRect();
    // Its first position, and those after a resize, are not journeys: no slide. But a
    // resize during a journey (the new page is taller and the window gets a scrollbar,
    // which narrows everything) only corrects where it lands: the slide goes on.
    // A resize before the slide has left (the new page is shorter and the scrollbar went
    // away): the slide about to leave will place it, from where it still is.
    if (!slide && leaving.current) return;
    const now = performance.now();
    if (slide) {
      leaving.current = false;
      slidUntil.current = now + SLIDE_MS;
    }
    const sliding = placed.current && now < slidUntil.current;
    mark.style.transitionDuration = sliding ? "" : "0s";
    // 3 px under the tab: on the bar's bottom border, where the kit draws its own.
    mark.style.transform = `translate(${box.left - origin.left}px, ${box.bottom - origin.top + 3}px) scaleX(${box.width})`;
    mark.style.opacity = "1";
    placed.current = true;
  }, []);

  // It leaves two frames after the route changes: once the new page is on screen. Moved in the
  // same frame as that render, it has no time left to slide (Firefox counts a transition from
  // the style change, not from the next paint).
  useEffect(() => {
    if (current === undefined) return undefined;
    leaving.current = placed.current;
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => place(true));
    });
    return () => cancelAnimationFrame(frame);
  }, [current, place]);

  // Tabs wrapping on another line, a font arriving: it follows at once.
  useEffect(() => {
    const element = track.current;
    if (!element) return undefined;
    const observer = new ResizeObserver(() => place(false));
    observer.observe(element);
    return () => observer.disconnect();
  }, [place]);

  // The selected tab is never left off screen. Arriving (a reload, a link from elsewhere), it
  // is centered. After a click the bar stays where it is, unless the tab sits under an
  // end's fade: then it comes just clear of it. Centering it there too moved the whole
  // bar under the pointer, and another tab ended up under it.
  const revealed = useRef(false);
  useEffect(() => {
    const element = scroller.current;
    if (!element || current === undefined) return undefined;
    // After the tabs have marked the selected one and the bar has its width.
    const frame = requestAnimationFrame(() => {
      if (revealed.current) reveal(element, "nearest", true);
      else reveal(element, "center", false);
      revealed.current = true;
    });
    return () => cancelAnimationFrame(frame);
  }, [current]);

  return (
    <Tabs selectedKey={current ?? kept} className="gap-8">
      <div className="relative">
        <div
          ref={scroller}
          // Native scrolling; reaching the end doesn't pull the page (or the browser's back gesture) along.
          className={cn("overflow-x-auto overscroll-x-contain scrollbar-none", FADE[fade])}
        >
          <div
            ref={track}
            className={cn("relative", variant === "line" ? "w-max min-w-full" : "w-max")}
          >
            <TabsList
              variant={variant}
              aria-label={label}
              className={cn(
                "flex-nowrap justify-start group-data-horizontal/tabs:h-auto",
                variant === "line" ? "w-full border-b pb-1" : "w-max",
              )}
            >
              {tabs.map((tab) => (
                <TabsTrigger
                  key={tab.to}
                  id={tab.to}
                  href={tab.to}
                  // Taller under a finger than under a mouse.
                  className={cn(
                    "flex-none px-3 pointer-coarse:h-10",
                    // The kit's own underline (a pseudo-element that only fades) gives way to the sliding one.
                    variant === "line" ? "h-8 after:hidden" : "h-7",
                  )}
                >
                  {tab.label()}
                </TabsTrigger>
              ))}
            </TabsList>
            {variant === "line" ? (
              // 1 px wide, stretched to the tab's width: shows where one went. No slide under reduced motion.
              <div
                ref={line}
                aria-hidden
                className="pointer-events-none absolute top-0 left-0 h-0.5 w-px origin-left bg-foreground opacity-0 transition-transform duration-200 ease-[cubic-bezier(0.77,0,0.175,1)] motion-reduce:transition-none"
              />
            ) : null}
          </div>
        </div>
        {/* For a mouse: the hidden tabs are one click away. A finger drags the bar; the
            keyboard and screen readers go through the tabs themselves. */}
        {(["start", "end"] as const).map((side) =>
          fade === side || fade === "both" ? (
            <Button
              key={side}
              variant="secondary"
              size="icon-xs"
              aria-hidden
              excludeFromTabOrder
              className={cn(
                // Its own layer, a hair inside the bar: nothing next to it paints over its edge.
                "absolute top-1 z-10 hidden rounded-full shadow-md pointer-fine:inline-flex",
                side === "start" ? "left-0.5" : "right-0.5",
              )}
              onPress={() => {
                const bar = scroller.current;
                if (!bar) return;
                bar.scrollBy({
                  left: (side === "start" ? -1 : 1) * bar.clientWidth * 0.7,
                  behavior: reducedMotion() ? "auto" : "smooth",
                });
              }}
            >
              {side === "start" ? <ChevronLeftIcon /> : <ChevronRightIcon />}
            </Button>
          ) : null,
        )}
      </div>
      {current !== undefined ? (
        <TabsContent id={current} className="text-base">
          {children}
        </TabsContent>
      ) : null}
    </Tabs>
  );
}

/**
 * Scrolls the bar to its selected tab: centered, or by just enough to clear the end it
 * is hidden at ("nearest"; nothing moves when it is in full view).
 */
function reveal(bar: HTMLElement, where: "center" | "nearest", smooth: boolean) {
  const tab = bar.querySelector<HTMLElement>("[data-selected]");
  if (!tab) return;
  const view = bar.getBoundingClientRect();
  const box = tab.getBoundingClientRect();
  let left: number;
  if (where === "center") {
    left = bar.scrollLeft + box.left - view.left - (view.width - box.width) / 2;
  } else if (box.left < view.left + EDGE) {
    left = bar.scrollLeft + box.left - view.left - EDGE;
  } else if (box.right > view.right - EDGE) {
    left = bar.scrollLeft + box.right - view.right + EDGE;
  } else return;
  bar.scrollTo({ left, behavior: smooth && !reducedMotion() ? "smooth" : "auto" });
}

function reducedMotion(): boolean {
  return globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}
