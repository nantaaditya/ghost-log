"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import type { Announcement } from "@/lib/db/schema";
import AnnouncementCard from "./AnnouncementCard";
import AnnouncementComments from "./AnnouncementComments";

type Props = {
  announcements: Announcement[];
  currentUserId: string;
  isAdmin: boolean;
};

const STEP = "inline-flex min-h-11 items-center px-2 text-[0.8rem] font-medium text-muted-foreground transition-colors hover:text-foreground disabled:opacity-40 disabled:hover:text-muted-foreground";

export default function AnnouncementBanner({ announcements, currentUserId, isAdmin }: Props) {
  const [activeIndex, setActiveIndex] = useState(0);

  if (announcements.length === 0) return null;

  const active = announcements[activeIndex];
  const hasMultiple = announcements.length > 1;

  function prev() {
    setActiveIndex((i) => Math.max(0, i - 1));
  }

  function next() {
    setActiveIndex((i) => Math.min(announcements.length - 1, i + 1));
  }

  return (
    <AnnouncementCard
      key={active.id}
      announcement={active}
      counter={
        hasMultiple ? (
          <span className="text-[0.75rem] tabular-nums text-muted-foreground">
            {activeIndex + 1} of {announcements.length}
          </span>
        ) : undefined
      }
      footer={
        <>
          <div className="border-t border-border pt-1">
            <AnnouncementComments announcementId={active.id} currentUserId={currentUserId} isAdmin={isAdmin} />
          </div>

          {hasMultiple && (
            <nav aria-label="Announcements" className="flex items-center gap-2 border-t border-border pt-1">
              <button onClick={prev} disabled={activeIndex === 0} className={STEP} aria-label="Previous announcement">
                ← Prev
              </button>

              <div className="flex flex-1 justify-center">
                {announcements.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setActiveIndex(i)}
                    aria-label={`Announcement ${i + 1}`}
                    aria-current={i === activeIndex ? "true" : undefined}
                    className="group inline-flex size-8 items-center justify-center rounded-full"
                  >
                    <span
                      className={cn(
                        "h-1.5 rounded-full transition-all duration-300",
                        i === activeIndex ? "w-5 bg-primary" : "w-1.5 bg-foreground/25 group-hover:bg-foreground/40",
                      )}
                    />
                  </button>
                ))}
              </div>

              <button
                onClick={next}
                disabled={activeIndex === announcements.length - 1}
                className={STEP}
                aria-label="Next announcement"
              >
                Next →
              </button>
            </nav>
          )}
        </>
      }
    />
  );
}
