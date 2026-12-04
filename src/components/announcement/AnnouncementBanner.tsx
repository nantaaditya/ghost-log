"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import type { Announcement } from "@/lib/db/schema";
import AnnouncementCard from "./AnnouncementCard";
import AnnouncementComments from "./AnnouncementComments";

type Props = {
  announcements: Announcement[];
  currentUserId: string;
  isAdmin: boolean;
  /** When given, each card is marked as new and can be acknowledged. */
  onGotIt?: (announcement: Announcement) => void;
};

const STEP = "inline-flex min-h-11 items-center rounded-full px-2 text-[0.8rem] font-medium text-muted-foreground transition-[color,transform] hover:text-foreground active:scale-95 active:text-foreground disabled:opacity-40 disabled:hover:text-muted-foreground";

function prefersReducedMotion(): boolean {
  return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Several announcements side by side in a snapping scroller. The browser does the swiping, so it tracks the
 * finger, keeps momentum, resists at the ends and can be grabbed mid-flight without any code of ours.
 */
export default function AnnouncementBanner({ announcements, currentUserId, isAdmin, onGotIt }: Props) {
  const [position, setPosition] = useState(0);
  const [height, setHeight] = useState<number>();
  const track = useRef<HTMLDivElement>(null);
  const slides = useRef<(HTMLDivElement | null)[]>([]);
  /** Where a button press is scrolling to, until it gets there or a finger takes over. */
  const heading = useRef<number | null>(null);
  const count = announcements.length;
  // The list can shrink under us when the server data is refreshed.
  const index = Math.max(0, Math.min(position, count - 1));

  // The scroller is as tall as the announcement on screen, not as the tallest one beside it.
  useEffect(() => {
    const slide = slides.current[index];
    if (!slide) return;
    const measure = () => setHeight(slide.offsetHeight || undefined);
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(slide);
    return () => observer.disconnect();
  }, [index, count]);

  if (count === 0) return null;

  // "Got it" sits above the card, so a long announcement can be put away without scrolling past it.
  const framed = (announcement: Announcement, card: React.ReactNode) =>
    onGotIt ? (
      <div className="rounded-3xl bg-linear-135 from-spot-from to-spot-to p-1.5 shadow-soft">
        <div className="flex items-center justify-between gap-3 py-1 pr-1 pl-3 text-spot-foreground">
          <span className="text-xs font-bold tracking-wider">NEW</span>
          <button
            type="button"
            onClick={() => onGotIt(announcement)}
            aria-label={`Got it: ${announcement.title}`}
            className="inline-flex min-h-11 items-center rounded-full bg-spot-foreground px-5 text-[0.85rem] font-semibold text-white transition-transform active:scale-95"
          >
            Got it
          </button>
        </div>
        <div className="rounded-2xl bg-card">{card}</div>
      </div>
    ) : (
      card
    );

  const commentsFor = (id: string) => (
    <div className="min-h-12 border-t border-border pt-1">
      <AnnouncementComments announcementId={id} currentUserId={currentUserId} isAdmin={isAdmin} />
    </div>
  );

  if (count === 1) {
    const only = announcements[0];
    return <div key={only.id}>{framed(only, <AnnouncementCard announcement={only} footer={commentsFor(only.id)} />)}</div>;
  }

  const clamp = (value: number) => Math.max(0, Math.min(count - 1, value));

  function goTo(next: number) {
    const target = clamp(next);
    if (target === index) return;
    heading.current = target;
    setPosition(target);
    const scroller = track.current;
    scroller?.scrollTo?.({ left: target * scroller.clientWidth, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  }

  function handleScroll() {
    const scroller = track.current;
    if (!scroller?.clientWidth) return;
    const at = clamp(Math.round(scroller.scrollLeft / scroller.clientWidth));
    if (heading.current === null) setPosition(at);
    else if (at === heading.current) heading.current = null;
  }

  const takeOver = () => {
    heading.current = null;
  };

  function handleKeyDown(event: React.KeyboardEvent) {
    // The comments dialog is portalled out of the carousel but its keys still bubble through React.
    if (!event.currentTarget.contains(event.target as Node)) return;
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    // Focus inside a card would be lost when that card goes off screen.
    if (slides.current[index]?.contains(event.target as Node)) track.current?.focus({ preventScroll: true });
    goTo(index + (event.key === "ArrowRight" ? 1 : -1));
  }

  return (
    <section aria-label="Announcements" aria-roledescription="carousel" onKeyDown={handleKeyDown} className="space-y-1">
      <p role="status" className="sr-only">
        Announcement {index + 1} of {count}: {announcements[index].title}
      </p>

      <div
        ref={track}
        data-testid="announcement-track"
        tabIndex={0}
        onScroll={handleScroll}
        onPointerDown={takeOver}
        onTouchStart={takeOver}
        onWheel={takeOver}
        style={{ height }}
        className="flex snap-x snap-mandatory items-start overflow-x-auto overflow-y-hidden overscroll-x-contain rounded-2xl transition-[height] duration-300 [scrollbar-width:none] motion-reduce:transition-none"
      >
        {announcements.map((announcement, i) => (
          <div
            key={announcement.id}
            ref={(node) => {
              slides.current[i] = node;
            }}
            data-testid="announcement-slide"
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${count}`}
            inert={i !== index}
            // The 1px padding keeps the card's outline from being clipped by the scroller.
            className="w-full shrink-0 snap-center snap-always p-px"
          >
            {framed(
              announcement,
              <AnnouncementCard
                announcement={announcement}
                counter={
                  <span className="text-[0.75rem] tabular-nums text-muted-foreground">
                    {i + 1} of {count}
                  </span>
                }
                // Comments are fetched per announcement, so only the ones you can reach next ask for them.
                footer={Math.abs(i - index) <= 1 ? commentsFor(announcement.id) : <div className="min-h-12" />}
              />,
            )}
          </div>
        ))}
      </div>

      <nav aria-label="Announcement pages" className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => goTo(index - 1)}
          disabled={index === 0}
          className={STEP}
          aria-label="Previous announcement"
        >
          ← Prev
        </button>

        <div className="flex flex-1 flex-wrap justify-center">
          {announcements.map((announcement, i) => (
            <button
              key={announcement.id}
              type="button"
              onClick={() => goTo(i)}
              aria-label={`Announcement ${i + 1}`}
              aria-current={i === index ? "true" : undefined}
              className="group inline-flex size-8 items-center justify-center rounded-full active:bg-muted"
            >
              <span
                className={cn(
                  "h-1.5 rounded-full transition-all duration-300",
                  i === index ? "w-5 bg-primary" : "w-1.5 bg-foreground/25 group-hover:bg-foreground/40",
                )}
              />
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => goTo(index + 1)}
          disabled={index === count - 1}
          className={STEP}
          aria-label="Next announcement"
        >
          Next →
        </button>
      </nav>
    </section>
  );
}
