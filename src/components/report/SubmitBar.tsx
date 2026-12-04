"use client";

import { Button } from "@/components/ui/button";

interface SubmitBarProps {
  submitting: boolean;
  error: string;
  lastSaved: Date | null;
}

function formatTime(date: Date): string {
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

/** Stays at the bottom of the screen while the form scrolls, so Submit is never a long scroll away. */
export default function SubmitBar({ submitting, error, lastSaved }: SubmitBarProps) {
  return (
    <div
      data-submit-bar
      className="material sticky bottom-0 z-20 -mx-5 border-t border-border px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:-mx-8 sm:px-8"
    >
      {error && (
        <p role="alert" className="mb-2 text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
        <p aria-live="polite" className="text-center text-xs text-muted-foreground sm:text-left">
          {lastSaved ? `Auto-saved ${formatTime(lastSaved)}` : "Drafts are saved in this browser"}
        </p>
        <Button type="submit" loading={submitting} size="xl" className="w-full sm:w-auto">
          {submitting ? "Submitting…" : "Submit Report"}
        </Button>
      </div>
    </div>
  );
}
