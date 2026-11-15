"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FileText, Sparkles, Copy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import AttentionList from "@/components/admin/AttentionList";
import HealthTrendChart from "@/components/admin/HealthTrendChart";
import StatusStrip from "@/components/admin/StatusStrip";
import TeamTable from "@/components/admin/TeamTable";
import { deriveRecap, type RosterMember } from "@/lib/report/recap";
import type { WeekHealthTrend } from "@/lib/db/health-trend";
import type { MemberRecap } from "./page";

type Props = {
  weekId: string;
  weeks: string[];
  memberRecaps: MemberRecap[];
  roster: RosterMember[];
  trend: WeekHealthTrend[];
};

export default function RecapClient({ weekId, weeks, memberRecaps, roster, trend }: Props) {
  const router = useRouter();
  const [summary, setSummary] = useState("");
  const [generating, setGenerating] = useState(false);
  const [savedPath, setSavedPath] = useState<string | null>(null);

  const recap = deriveRecap({ roster, submitted: memberRecaps });

  async function handleGenerateSummary() {
    setGenerating(true);
    try {
      const res = await fetch("/api/admin/recap/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ weekId }),
      });
      const json = await res.json();
      if (json.success) {
        setSummary(json.data.summary);
        setSavedPath(json.data.savedPath ?? null);
        toast.success(json.data.savedToOneDrive ? "Saved to OneDrive" : "Generated");
      } else {
        toast.error(json.error ?? "Failed");
      }
    } catch {
      toast.error("Failed");
    } finally {
      setGenerating(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <label htmlFor="week-select" className="shrink-0 text-[0.8rem] font-medium text-muted-foreground">
            Week
          </label>
          <select
            id="week-select"
            value={weekId}
            onChange={(event) => router.push(`?week=${event.target.value}`)}
            className="min-h-11 rounded-xl border border-border bg-background px-3.5 py-2 font-mono text-base outline-none transition-colors focus-visible:border-ring sm:min-h-9 sm:text-[0.8rem]"
          >
            {weeks.map((week) => (
              <option key={week} value={week}>
                {week}
              </option>
            ))}
          </select>
        </div>
        <Button
          onClick={handleGenerateSummary}
          disabled={recap.members.length === 0}
          loading={generating}
          size="sm"
          className="min-h-11 w-full sm:min-h-0 sm:w-auto"
        >
          <Sparkles className="h-3.5 w-3.5" />
          {generating ? "Generating…" : "AI Summary"}
        </Button>
      </div>

      <AttentionList
        weekId={weekId}
        offTrack={recap.offTrack}
        notSubmitted={recap.notSubmitted}
        unreadable={recap.unreadable}
        escalations={recap.escalations}
      />

      <StatusStrip submitted={recap.submittedCount} total={recap.rosterSize} counts={recap.healthCounts} />

      {recap.members.length === 0 ? (
        <EmptyState
          icon={<FileText className="h-5 w-5" />}
          title="No reports for this week"
          description={`No submitted reports could be read for ${weekId}.`}
        />
      ) : (
        <section className="space-y-3">
          <h2 className="text-[0.9rem] font-semibold tracking-tight">Team status</h2>
          <TeamTable weekId={weekId} members={recap.members} />
        </section>
      )}

      <section className="space-y-3">
        <h2 className="text-[0.9rem] font-semibold tracking-tight">8-week trend</h2>
        <div className="rounded-2xl border border-border bg-card p-5">
          <HealthTrendChart weeks={trend} variant="full" />
        </div>
      </section>

      {generating && (
        <div className="space-y-3 rounded-2xl border border-border bg-card p-6">
          <div className="skeleton h-4 w-1/3" />
          <div className="skeleton h-3 w-full" />
          <div className="skeleton h-3 w-5/6" />
        </div>
      )}

      {!generating && summary && (
        <section className="space-y-3 rounded-2xl border border-primary/30 bg-card p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-[0.9rem] font-semibold tracking-tight">AI Executive Summary</h2>
            <Button
              size="xs"
              variant="ghost"
              onClick={() => {
                navigator.clipboard.writeText(summary);
                toast.success("Copied");
              }}
            >
              <Copy className="h-3 w-3" />
              Copy
            </Button>
          </div>
          {savedPath && <p className="font-mono text-[0.7rem] text-muted-foreground">{savedPath}</p>}
          <p className="whitespace-pre-wrap text-[0.85rem] leading-relaxed">{summary}</p>
        </section>
      )}
    </div>
  );
}
