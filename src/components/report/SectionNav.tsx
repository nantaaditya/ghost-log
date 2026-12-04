"use client";

import { useEffect, useRef } from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";
import { SPRING_SETTLE } from "@/lib/gesture/swipe";
import { useActiveSection } from "./use-active-section";

export interface SectionNavItem {
  /** Anchor id: the section element is `section-<id>`. */
  id: string;
  label: string;
  /** Items in a list section; null for sections that are not lists. */
  count: number | null;
}

interface SectionNavProps {
  items: readonly SectionNavItem[];
  className?: string;
}

function describe(item: SectionNavItem): string | undefined {
  if (!item.count) return undefined;
  return `${item.label}, ${item.count} ${item.count === 1 ? "item" : "items"}`;
}

/** Jump links to each part of the report. A row of chips on a phone, a sticky list on a wide screen. */
export default function SectionNav({ items, className }: SectionNavProps) {
  const { activeId, select } = useActiveSection(items.map((item) => item.id));
  const list = useRef<HTMLOListElement>(null);

  // On a phone the chips scroll sideways: keep the current one in sight without moving the page.
  useEffect(() => {
    const strip = list.current;
    const current = strip?.querySelector<HTMLElement>("[aria-current]");
    if (!strip || !current) return;
    strip.scrollTo?.({ left: current.offsetLeft - (strip.clientWidth - current.offsetWidth) / 2, behavior: "smooth" });
  }, [activeId]);

  return (
    <nav
      aria-label="Report sections"
      className={cn(
        "material sticky top-[calc(3.75rem+env(safe-area-inset-top))] z-10 -mx-5 border-b border-border px-5 pb-2 pt-2 sm:-mx-8 sm:px-8",
        "lg:top-24 lg:z-auto lg:mx-0 lg:self-start lg:border-0 lg:!bg-transparent lg:p-0 lg:!backdrop-filter-none",
        className,
      )}
    >
      <ol ref={list} className="relative flex gap-1 overflow-x-auto overscroll-x-contain [scrollbar-width:none] lg:flex-col lg:overflow-visible">
        {items.map((item) => (
          <li key={item.id} className="shrink-0">
            <a
              href={`#section-${item.id}`}
              aria-label={describe(item)}
              aria-current={item.id === activeId ? "location" : undefined}
              onClick={() => select(item.id)}
              className={cn(
                "relative flex min-h-11 items-center gap-2 rounded-full px-3.5 text-[0.8rem] font-medium transition-colors active:bg-muted lg:min-h-9 lg:rounded-lg",
                item.id === activeId ? "text-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {item.id === activeId && (
                <motion.span
                  layoutId="section-pill"
                  aria-hidden="true"
                  transition={SPRING_SETTLE}
                  className="absolute inset-0 rounded-[inherit] bg-muted"
                />
              )}
              <span className="relative">{item.label}</span>
              {item.count ? (
                <span className="relative rounded bg-primary/10 px-1.5 font-mono text-[0.7rem] tabular-nums text-primary">
                  {item.count}
                </span>
              ) : null}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
