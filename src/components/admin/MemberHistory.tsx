import { FileText } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { LinkButton } from "@/components/ui/link-button";
import { WeekCode } from "@/components/ui/week-code";

export interface HistoryEntry {
  id: string;
  weekId: string;
  status: string;
  submittedAt: Date | null;
  updatedAt: Date;
}

interface MemberHistoryProps {
  userId: string;
  reports: readonly HistoryEntry[];
}

function formatDate(date: Date): string {
  return new Date(date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function describe(report: HistoryEntry): string {
  if (report.status === "submitted") return `Submitted · ${formatDate(report.submittedAt ?? report.updatedAt)}`;
  return `Draft · updated ${formatDate(report.updatedAt)}`;
}

/** Every report a member has written. Submitted ones open; a draft is only a draft. */
export default function MemberHistory({ userId, reports }: MemberHistoryProps) {
  if (reports.length === 0) {
    return (
      <EmptyState
        icon={<FileText className="h-5 w-5" />}
        title="No reports yet"
        description="This member hasn't submitted any reports."
      />
    );
  }

  return (
    <section aria-label="Report history" className="space-y-3">
      <div className="flex items-baseline justify-between">
        <h2 className="text-[0.9rem] font-semibold tracking-tight">Report history</h2>
        <span className="font-mono text-xs tabular-nums text-muted-foreground">{reports.length}</span>
      </div>
      <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
        {reports.map((report) => (
          <li key={report.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
            <div className="min-w-0">
              <WeekCode weekId={report.weekId} className="text-[0.9rem] font-medium" />
              <p className="text-xs text-muted-foreground">{describe(report)}</p>
            </div>
            {report.status === "submitted" && (
              <LinkButton
                href={`/admin/reports/${userId}/${report.weekId}`}
                variant="outline"
                size="sm"
                aria-label={`View report ${report.weekId}`}
                className="min-h-11 sm:min-h-8"
              >
                View
              </LinkButton>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
