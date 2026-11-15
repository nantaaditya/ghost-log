import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { HealthPill } from "@/components/ui/health-pill";
import FlagBadges from "./FlagBadges";
import type { RecapRow } from "@/lib/report/recap";

interface TeamTableProps {
  weekId: string;
  /** Already in the order to show: worst health first. */
  members: readonly RecapRow[];
}

/** One row per member who submitted. The whole row opens that member's report for the week. */
export default function TeamTable({ weekId, members }: TeamTableProps) {
  if (members.length === 0) return null;

  return (
    <ul aria-label="Team status" className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
      {members.map((member) => (
        <li key={member.userId}>
          <Link
            href={`/admin/reports/${member.userId}/${weekId}`}
            className="group grid min-h-14 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 px-4 py-3 transition-colors hover:bg-muted md:grid-cols-[9rem_auto_auto_minmax(0,1fr)_auto]"
          >
            <span className="truncate text-[0.9rem] font-medium">{member.userName}</span>
            <HealthPill value={member.health} />
            <span
              data-flags
              // With nothing to show, the row would only add dead space on a phone; the wide grid still needs the cell.
              className={`col-span-2 flex-wrap items-center gap-1.5 md:col-span-1 md:flex ${
                member.escalationCount + member.incidentCount > 0 ? "flex" : "hidden"
              }`}
            >
              <FlagBadges escalationCount={member.escalationCount} incidentCount={member.incidentCount} />
            </span>
            <span className="hidden min-w-0 truncate text-[0.8rem] text-muted-foreground md:block">
              {member.priority || "—"}
            </span>
            <ArrowRight
              aria-hidden="true"
              className="hidden size-4 text-muted-foreground transition-colors group-hover:text-foreground md:block"
            />
          </Link>
        </li>
      ))}
    </ul>
  );
}
