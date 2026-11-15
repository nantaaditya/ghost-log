import { HealthPill } from "@/components/ui/health-pill";
import type { HealthIndicator } from "@/types/report";

interface StatusStripProps {
  submitted: number;
  total: number;
  counts: Record<HealthIndicator, number>;
}

const STATES: readonly HealthIndicator[] = ["on-track", "at-risk", "off-track"];

/** The week in one line: how much of the team submitted, and how those reports split by health. */
export default function StatusStrip({ submitted, total, counts }: StatusStripProps) {
  const rate = total > 0 ? Math.round((submitted / total) * 100) : 0;

  return (
    <section
      aria-label="Week at a glance"
      className="grid gap-5 rounded-2xl border border-border bg-card p-5 sm:grid-cols-[auto_1fr] sm:items-center sm:gap-10"
    >
      <div className="space-y-2">
        <p className="text-sm">
          <span className="font-mono text-3xl font-semibold tabular-nums">{submitted}</span> of{" "}
          <span className="font-mono tabular-nums">{total}</span> submitted
        </p>
        <div className="flex items-center gap-3">
          <div aria-hidden="true" className="h-1.5 w-40 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-primary" style={{ width: `${rate}%` }} />
          </div>
          <span className="font-mono text-xs tabular-nums text-muted-foreground">{rate}%</span>
        </div>
      </div>

      <ul aria-label="Health of submitted reports" className="flex flex-wrap gap-x-8 gap-y-3 sm:justify-end">
        {STATES.map((state) => (
          <li key={state} className="flex items-center gap-2.5">
            <span className="font-mono text-2xl font-semibold tabular-nums">{counts[state]}</span>
            <HealthPill value={state} />
          </li>
        ))}
      </ul>
    </section>
  );
}
