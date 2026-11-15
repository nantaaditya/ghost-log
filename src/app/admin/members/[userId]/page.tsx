import { auth } from "@/lib/auth/config";
import { db } from "@/lib/db/client";
import { users, reports } from "@/lib/db/schema";
import { eq, desc } from "drizzle-orm";
import { redirect, notFound } from "next/navigation";
import { LinkButton } from "@/components/ui/link-button";
import { PageShell } from "@/components/layout/PageShell";
import { PageHeader } from "@/components/layout/PageHeader";
import MemberHistory from "@/components/admin/MemberHistory";
import MemberStatus from "@/components/admin/MemberStatus";

type Props = { params: Promise<{ userId: string }> };

export default async function MemberHistoryPage({ params }: Props) {
  const session = await auth();
  if (!session?.user || (session.user as { role: string }).role !== "admin") {
    redirect("/");
  }

  const { userId } = await params;

  const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!user) notFound();

  const memberReports = await db
    .select({
      id: reports.id,
      weekId: reports.weekId,
      status: reports.status,
      submittedAt: reports.submittedAt,
      updatedAt: reports.updatedAt,
    })
    .from(reports)
    .where(eq(reports.userId, userId))
    .orderBy(desc(reports.updatedAt));

  return (
    <PageShell maxWidth="3xl">
      <PageHeader
        title={user.name}
        actions={
          <LinkButton href="/admin" variant="ghost" size="sm">← Admin</LinkButton>
        }
      />

      <div className="flex flex-wrap items-center gap-3">
        <span className="text-sm text-muted-foreground">{user.email}</span>
        <MemberStatus status={user.status} />
      </div>

      <MemberHistory userId={userId} reports={memberReports} />
    </PageShell>
  );
}
