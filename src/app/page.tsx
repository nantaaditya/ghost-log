import { auth } from "@/lib/auth/config";
import { db } from "@/lib/db/client";
import { reports } from "@/lib/db/schema";
import { eq, desc, ne, and, inArray } from "drizzle-orm";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";
import { getCurrentWeekId, getRecentPastWeekIds, groupWeekIdsByMonth } from "@/lib/week/iso-week";
import { AppTabBar, AppTopBar } from "@/components/layout/AppNav";
import CommunicationGuide from "@/components/dashboard/CommunicationGuide";
import CatchUpStrip from "@/components/dashboard/CatchUpStrip";
import ReportHistory from "@/components/dashboard/ReportHistory";
import TeamActivity from "@/components/dashboard/TeamActivity";
import ThisWeekPanel, { type ThisWeekState } from "@/components/dashboard/ThisWeekPanel";
import { PageShell } from "@/components/layout/PageShell";
import { AnnouncementsProvider, EarlierAnnouncements, NewAnnouncements } from "@/components/announcement/Announcements";
import { ACK_COOKIE, parseAck } from "@/lib/announcement/ack";
import { cookies } from "next/headers";
import { listPublished } from "@/lib/announcement/repository";
import { getUnreadTotal } from "@/lib/coach/unread";
import { getActiveViewer } from "@/lib/coach/viewer";

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/signin");

  const isAdmin = (session.user as { role: string }).role === "admin";
  const currentWeekId = getCurrentWeekId();
  const userName = session.user.name ?? "User";

  const now = new Date();
  const recentWeekIds = getRecentPastWeekIds(8, now);
  const [userReports, teamPastRaw, publishedAnnouncements, recentUserReports, unreadMessages] = await Promise.all([
    db
      .select()
      .from(reports)
      .where(eq(reports.userId, session.user.id))
      .orderBy(desc(reports.updatedAt))
      .limit(20),
    db
      .select({ weekId: reports.weekId })
      .from(reports)
      .where(and(eq(reports.status, "submitted"), ne(reports.weekId, currentWeekId)))
      .orderBy(desc(reports.submittedAt)),
    listPublished(now),
    db
      .select({ weekId: reports.weekId })
      .from(reports)
      .where(and(eq(reports.userId, session.user.id), inArray(reports.weekId, recentWeekIds))),
    // Role comes from the database, not the session token, which can be up to 30 days stale.
    getActiveViewer().then((viewer) => (viewer ? getUnreadTotal(viewer) : 0)),
  ]);

  const acknowledged = parseAck((await cookies()).get(ACK_COOKIE)?.value);

  const currentWeekReport = userReports.find((r) => r.weekId === currentWeekId);
  const pastReports = userReports.filter((r) => r.weekId !== currentWeekId);

  const thisWeekState: ThisWeekState = !currentWeekReport
    ? "not-started"
    : currentWeekReport.status === "draft"
      ? "draft"
      : "submitted";

  const reportedRecentWeekIds = new Set(recentUserReports.map((r) => r.weekId));
  const skippedWeeks = recentWeekIds.filter((weekId) => !reportedRecentWeekIds.has(weekId));

  const weekCountMap = new Map<string, number>();
  for (const r of teamPastRaw) {
    weekCountMap.set(r.weekId, (weekCountMap.get(r.weekId) ?? 0) + 1);
  }
  const teamPastWeeks = Array.from(weekCountMap.entries()).map(([weekId, count]) => ({ weekId, count }));
  const teamPastWeekGroups = groupWeekIdsByMonth(teamPastWeeks);

  const nav = { isAdmin, unreadMessages, current: "home" as const };

  return (
    <AnnouncementsProvider
      announcements={publishedAnnouncements}
      acknowledged={acknowledged}
      currentUserId={session.user.id}
      isAdmin={isAdmin}
    >
      <AppTopBar userName={userName} {...nav} />
      <PageShell maxWidth="6xl" className="space-y-6 pt-5 pb-[calc(5.5rem+env(safe-area-inset-bottom))] sm:pt-7 md:pb-12">
        <h1 className="sr-only">Weekly reports</h1>

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-8">
          <div className="min-w-0 space-y-6">
            <NewAnnouncements />
            <ThisWeekPanel
              weekId={currentWeekId}
              state={thisWeekState}
              submittedAt={currentWeekReport?.submittedAt ?? null}
            />
            <CatchUpStrip weekIds={skippedWeeks} />
            <ReportHistory reports={pastReports} />
            <CommunicationGuide />
          </div>

          <aside className="min-w-0 space-y-6">
            <EarlierAnnouncements />
            <TeamActivity groups={teamPastWeekGroups} />
          </aside>
        </div>
      </PageShell>
      <AppTabBar {...nav} />
    </AnnouncementsProvider>
  );
}
