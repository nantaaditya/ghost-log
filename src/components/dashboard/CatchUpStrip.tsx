import { LinkButton } from "@/components/ui/link-button";
import { WeekCode } from "@/components/ui/week-code";

interface CatchUpStripProps {
  weekIds: readonly string[];
}

/** Weeks in the recent past with no report, one tap each to backfill. Nothing when there are none. */
export default function CatchUpStrip({ weekIds }: CatchUpStripProps) {
  if (weekIds.length === 0) return null;
  const count = weekIds.length;

  return (
    <section
      aria-label="Catch up"
      className="rounded-2xl border border-accent/50 bg-accent/10 px-4 py-3 sm:flex sm:items-center sm:justify-between sm:gap-4"
    >
      <p className="text-[0.85rem] font-medium">
        {count} {count === 1 ? "week" : "weeks"} without a report
      </p>
      <ul className="mt-2 flex flex-wrap gap-2 sm:mt-0">
        {weekIds.map((weekId) => (
          <li key={weekId}>
            <LinkButton href={`/report/${weekId}`} variant="outline" size="sm" aria-label={`Backfill ${weekId}`}>
              <WeekCode weekId={weekId} />
              <span>Backfill</span>
            </LinkButton>
          </li>
        ))}
      </ul>
    </section>
  );
}
