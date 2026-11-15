import { db } from "@/lib/db/client";
import { users, reports } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { getCurrentWeekId } from "@/lib/week/iso-week";
import { readFile } from "@/lib/graph/files";
import { buildReportPath } from "@/lib/graph/paths";
import { parseReport } from "@/lib/markdown/parse";
import { getHealthTrend } from "@/lib/db/reports";
import { deriveRecap, type RecapMember } from "@/lib/report/recap";
import { LinkButton } from "@/components/ui/link-button";
import { WeekCode } from "@/components/ui/week-code";
import AttentionList from "@/components/admin/AttentionList";
import HealthTrendChart from "@/components/admin/HealthTrendChart";
import StatusStrip from "@/components/admin/StatusStrip";
import TeamTable from "@/components/admin/TeamTable";

export default async function TeamDashboard() {
  const weekId = getCurrentWeekId();
  const [activeMembers, submitted, trend] = await Promise.all([
    db
      .select({ id: users.id, name: users.name })
      .from(users)
      .where(and(eq(users.role, "member"), eq(users.status, "active"))),
    db
      .select({ userId: reports.userId, userName: users.name })
      .from(reports)
      .innerJoin(users, eq(reports.userId, users.id))
      .where(and(eq(reports.weekId, weekId), eq(reports.status, "submitted"))),
    getHealthTrend(8),
  ]);

  // A report whose file cannot be read or parsed stays in the count as submitted; the recap says so.
  const settled = await Promise.allSettled(
    submitted.map(async ({ userId, userName }): Promise<RecapMember> => {
      const markdown = await readFile(buildReportPath(userName, weekId));
      return { userId, userName, report: parseReport(markdown) };
    }),
  );
  const submittedMembers: RecapMember[] = settled.map((result, index) =>
    result.status === "fulfilled" ? result.value : { ...submitted[index], report: null },
  );

  const recap = deriveRecap({ roster: activeMembers, submitted: submittedMembers });

  return (
    <>
      <AttentionList
        weekId={weekId}
        offTrack={recap.offTrack}
        notSubmitted={recap.notSubmitted}
        unreadable={recap.unreadable}
        escalations={recap.escalations}
      />

      <StatusStrip submitted={recap.submittedCount} total={recap.rosterSize} counts={recap.healthCounts} />

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-[0.9rem] font-semibold tracking-tight">
            This week <WeekCode weekId={weekId} className="font-normal text-muted-foreground" />
          </h2>
          <LinkButton href={`/admin/recap?week=${weekId}`} variant="outline" size="sm">
            Full recap
          </LinkButton>
        </div>
        <TeamTable weekId={weekId} members={recap.members} />
      </section>

      <section className="space-y-3">
        <h2 className="text-[0.9rem] font-semibold tracking-tight">8-week trend</h2>
        <div className="rounded-2xl border border-border bg-card p-5">
          <HealthTrendChart weeks={trend} variant="compact" />
        </div>
      </section>
    </>
  );
}
