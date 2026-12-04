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
      className="surface overflow-hidden px-4 py-3 sm:flex sm:items-center sm:justify-between sm:gap-4"
    >
      <p className="text-[0.85rem] font-medium">
        {count} {count === 1 ? "week" : "weeks"} without a report
      </p>
      <ul className="-mx-4 mt-2 flex snap-x scroll-px-4 gap-2 overflow-x-auto overscroll-x-contain px-4 py-1 sm:mx-0 sm:mt-0 sm:flex-wrap sm:overflow-visible sm:px-0">
        {weekIds.map((weekId) => (
          <li key={weekId} className="shrink-0 snap-start">
            <LinkButton href={`/report/${weekId}`} variant="outline" size="lg" className="px-4" aria-label={`Backfill ${weekId}`}>
              <WeekCode weekId={weekId} />
              <span>Backfill</span>
            </LinkButton>
          </li>
        ))}
      </ul>
    </section>
  );
}
