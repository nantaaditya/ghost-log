import { auth } from "@/lib/auth/config";
import { db } from "@/lib/db/client";
import { reports } from "@/lib/db/schema";
import { eq, desc, ne, and, inArray } from "drizzle-orm";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";
import { LinkButton } from "@/components/ui/link-button";
import { getCurrentWeekId, getRecentPastWeekIds, groupWeekIdsByMonth } from "@/lib/week/iso-week";
import SignOutButton from "@/components/SignOutButton";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import CommunicationGuide from "@/components/dashboard/CommunicationGuide";
import CatchUpStrip from "@/components/dashboard/CatchUpStrip";
import ReportHistory from "@/components/dashboard/ReportHistory";
import TeamActivity from "@/components/dashboard/TeamActivity";
import ThisWeekPanel, { type ThisWeekState } from "@/components/dashboard/ThisWeekPanel";
import { PageShell } from "@/components/layout/PageShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { ShieldCheck, MessagesSquare } from "lucide-react";
import AnnouncementBanner from "@/components/announcement/AnnouncementBanner";
import { listPublished } from "@/lib/announcement/repository";
import { getUnreadTotal } from "@/lib/coach/unread";
import { getActiveViewer } from "@/lib/coach/viewer";

function initials(name: string) {
  return name.split(" ").slice(0, 2).map((w) => w[0]).join("").toUpperCase();
}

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

  return (
    <PageShell maxWidth="4xl">
      <PageHeader
        title="Weekly reports"
        subtitle={userName}
        leading={
          <div
            aria-hidden="true"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-muted ring-1 ring-border"
          >
            <span className="text-xs font-semibold text-foreground">{initials(userName)}</span>
          </div>
        }
        actions={
          <div className="flex items-center gap-1">
            <ThemeToggle />
            <LinkButton
              href="/coach"
              variant="ghost"
              size="sm"
              aria-label={unreadMessages > 0 ? `1:1, ${unreadMessages} unread` : "1:1"}
            >
              <MessagesSquare className="h-3.5 w-3.5" />
              1:1
              {unreadMessages > 0 && (
                <span
                  aria-hidden
                  className="ml-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[0.65rem] font-semibold text-primary-foreground"
                >
                  {unreadMessages}
                </span>
              )}
            </LinkButton>
            {isAdmin && (
              <LinkButton href="/admin" variant="ghost" size="sm">
                <ShieldCheck className="h-3.5 w-3.5" />
                Admin
              </LinkButton>
            )}
            <SignOutButton />
          </div>
        }
      />

      <AnnouncementBanner
        announcements={publishedAnnouncements}
        currentUserId={session.user.id}
        isAdmin={isAdmin}
      />

      <CatchUpStrip weekIds={skippedWeeks} />

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="min-w-0 space-y-8">
          <ThisWeekPanel
            weekId={currentWeekId}
            state={thisWeekState}
            submittedAt={currentWeekReport?.submittedAt ?? null}
          />
          <CommunicationGuide />
        </div>

        <aside className="min-w-0 space-y-8">
          <ReportHistory reports={pastReports} />
          <TeamActivity groups={teamPastWeekGroups} />
        </aside>
      </div>
    </PageShell>
  );
}
