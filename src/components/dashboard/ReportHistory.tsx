import { LinkButton } from "@/components/ui/link-button";
import { WeekCode } from "@/components/ui/week-code";

export interface HistoryReport {
  id: string;
  weekId: string;
  status: "draft" | "submitted";
  submittedAt: Date | null;
}

interface ReportHistoryProps {
  reports: readonly HistoryReport[];
  limit?: number;
}

const DEFAULT_LIMIT = 8;

function formatDay(date: Date): string {
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function statusText(report: HistoryReport): string {
  if (report.status === "draft") return "Draft";
  return report.submittedAt ? `Submitted · ${formatDay(report.submittedAt)}` : "Submitted";
}

/** Past reports. Every action is always on screen: a phone has no hover to reveal them. */
export default function ReportHistory({ reports, limit = DEFAULT_LIMIT }: ReportHistoryProps) {
  if (reports.length === 0) return null;

  return (
    <section aria-label="Your reports">
      <div className="flex items-baseline justify-between">
        <h2 className="text-[0.9rem] font-semibold tracking-tight">Your reports</h2>
        <span className="font-mono text-xs tabular-nums text-muted-foreground">{reports.length}</span>
      </div>

      <ul className="mt-3 divide-y divide-border surface">
        {reports.slice(0, limit).map((report) => (
          <li key={report.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-4 py-2.5">
            <div className="min-w-0">
              <WeekCode weekId={report.weekId} className="text-[0.85rem] font-medium" />
              <p className="text-xs text-muted-foreground">{statusText(report)}</p>
            </div>
            <div className="flex items-center gap-1">
              {report.status === "submitted" ? (
                <>
                  <LinkButton
                    href={`/report/${report.weekId}/view`}
                    variant="ghost"
                    size="lg"
                    className="px-3.5"
                    aria-label={`View report ${report.weekId}`}
                  >
                    View
                  </LinkButton>
                  <LinkButton
                    href={`/report/${report.weekId}`}
                    variant="ghost"
                    size="lg"
                    className="px-3.5"
                    aria-label={`Edit report ${report.weekId}`}
                  >
                    Edit
                  </LinkButton>
                </>
              ) : (
                <LinkButton
                  href={`/report/${report.weekId}`}
                  variant="outline"
                  size="lg"
                    className="px-3.5"
                  aria-label={`Continue report ${report.weekId}`}
                >
                  Continue
                </LinkButton>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
