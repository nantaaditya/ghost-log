import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { HealthPill } from "@/components/ui/health-pill";
import type { RecapEscalation } from "@/lib/report/recap";

interface AttentionListProps {
  weekId: string;
  offTrack: readonly string[];
  notSubmitted: readonly string[];
  unreadable: readonly string[];
  escalations: readonly RecapEscalation[];
}

const LABEL = "inline-flex h-6 w-fit shrink-0 items-center whitespace-nowrap rounded-md px-2 text-[0.72rem] font-medium";

/** What the manager should look at first. Quiet when there is nothing. */
export default function AttentionList({ weekId, offTrack, notSubmitted, unreadable, escalations }: AttentionListProps) {
  const nothing =
    offTrack.length === 0 && notSubmitted.length === 0 && unreadable.length === 0 && escalations.length === 0;

  if (nothing) {
    return (
      <p className="rounded-2xl border border-border bg-card px-4 py-3 text-sm text-muted-foreground">
        Nothing needs attention this week.
      </p>
    );
  }

  return (
    <section aria-label="Needs attention" className="space-y-4 rounded-2xl border border-destructive/40 bg-card p-5">
      <h2 className="text-[0.9rem] font-semibold tracking-tight">Needs attention</h2>

      <ul className="space-y-3">
        {offTrack.length > 0 && (
          <li className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <HealthPill value="off-track" />
            <span className="text-[0.85rem] font-medium">{offTrack.join(", ")}</span>
          </li>
        )}

        {notSubmitted.length > 0 && (
          <li className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className={`${LABEL} bg-muted text-foreground`}>Not submitted</span>
            <span className="text-[0.85rem] font-medium">{notSubmitted.join(", ")}</span>
          </li>
        )}

        {unreadable.length > 0 && (
          <li className="space-y-1">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className={`${LABEL} bg-accent/20 text-accent-ink`}>Report could not be read</span>
              <span className="text-[0.85rem] font-medium">{unreadable.join(", ")}</span>
            </div>
            <p className="text-[0.8rem] text-muted-foreground">
              They did submit. Check the OneDrive connection, then open their report to retry.
            </p>
          </li>
        )}

        {escalations.length > 0 && (
          <li className="space-y-1">
            <p className="text-[0.75rem] font-semibold uppercase tracking-wide text-muted-foreground">
              Escalations <span className="font-mono tabular-nums">({escalations.length})</span>
            </p>
            <ul>
              {escalations.map((escalation, index) => (
                <li key={`${escalation.userId}-${index}`}>
                  <Link
                    href={`/admin/reports/${escalation.userId}/${weekId}`}
                    className="group -mx-2 flex min-h-11 items-center gap-3 rounded-lg px-2 text-[0.85rem] transition-colors hover:bg-muted"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="font-medium">{escalation.userName}</span>
                      <span className="text-muted-foreground">
                        {" "}
                        — {escalation.project}: {escalation.ask}
                      </span>
                    </span>
                    <ArrowRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground group-hover:text-foreground" />
                  </Link>
                </li>
              ))}
            </ul>
          </li>
        )}
      </ul>
    </section>
  );
}
