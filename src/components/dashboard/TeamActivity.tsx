import Link from "next/link";
import { WeekCode } from "@/components/ui/week-code";

interface ActivityWeek {
  weekId: string;
  count: number;
}

interface ActivityGroup {
  monthLabel: string;
  items: readonly ActivityWeek[];
}

interface TeamActivityProps {
  groups: readonly ActivityGroup[];
}

const MAX_MONTHS = 2;
const MAX_WEEKS_PER_MONTH = 4;

export default function TeamActivity({ groups }: TeamActivityProps) {
  if (groups.length === 0) return null;

  return (
    <section aria-label="Team activity" className="space-y-4">
      <h2 className="text-[0.9rem] font-semibold tracking-tight">Team activity</h2>
      {groups.slice(0, MAX_MONTHS).map((group) => (
        <div key={group.monthLabel} className="space-y-1">
          <h3 className="px-3 text-[0.7rem] font-semibold uppercase tracking-wide text-muted-foreground">
            {group.monthLabel}
          </h3>
          <ul className="divide-y divide-border overflow-hidden surface">
            {group.items.slice(0, MAX_WEEKS_PER_MONTH).map(({ weekId, count }) => (
              <li key={weekId}>
                <Link
                  href={`/team/${weekId}`}
                  className="flex min-h-12 items-center justify-between gap-3 px-4 text-[0.85rem] transition-colors hover:bg-muted active:bg-muted"
                >
                  <WeekCode weekId={weekId} />
                  <span className="text-xs text-muted-foreground">
                    {count} {count === 1 ? "report" : "reports"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
