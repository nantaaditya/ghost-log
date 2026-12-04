"use client";

import { useCallback, useEffect, useState } from "react";
import type { ReportData } from "@/types/report";

const DRAFT_KEY = "report-draft";
const AUTOSAVE_DELAY_MS = 2000;

interface UseReportDraftArgs {
  weekId: string;
  /** An existing report is being edited, so a browser draft must not overwrite it. */
  hasInitial: boolean;
  values: ReportData;
  reset: (values: ReportData) => void;
}

/** Keeps an unsent report in this browser's localStorage, per week. It does not leave the device. */
export function useReportDraft({ weekId, hasInitial, values, reset }: UseReportDraftArgs) {
  const [draftRestored, setDraftRestored] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const key = `${DRAFT_KEY}-${weekId}`;

  useEffect(() => {
    if (hasInitial) return;
    // localStorage only exists in the browser, so the read has to wait until after mount. It runs in a
    // timer callback, not the effect body, so the state update is a response to an external read.
    const timer = setTimeout(() => {
      let saved: ReportData | null = null;
      try {
        const raw = localStorage.getItem(key);
        saved = raw ? (JSON.parse(raw) as ReportData) : null;
      } catch {
        // A draft that cannot be read is treated as no draft; the next autosave replaces it.
        saved = null;
      }
      if (saved) {
        reset(saved);
        setDraftRestored(true);
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [key, hasInitial, reset]);

  useEffect(() => {
    if (hasInitial) return;
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(key, JSON.stringify(values));
        setLastSaved(new Date());
      } catch {
        // Storage can be full or blocked (private mode); the report itself is unaffected.
      }
    }, AUTOSAVE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [values, key, hasInitial]);

  const clearDraft = useCallback(() => {
    try {
      localStorage.removeItem(key);
    } catch {
      // Nothing to clear if storage is unavailable.
    }
  }, [key]);

  return { draftRestored, setDraftRestored, lastSaved, clearDraft };
}
