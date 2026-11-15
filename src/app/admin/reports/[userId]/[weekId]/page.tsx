import { auth } from "@/lib/auth/config";
import { db } from "@/lib/db/client";
import { users } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { redirect, notFound } from "next/navigation";
import { isValidWeekId } from "@/lib/week/iso-week";
import { readFile } from "@/lib/graph/files";
import { buildReportPath } from "@/lib/graph/paths";
import { parseReport } from "@/lib/markdown/parse";
import { LinkButton } from "@/components/ui/link-button";
import { HealthPill } from "@/components/ui/health-pill";
import { PageShell } from "@/components/layout/PageShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import FlagBadges from "@/components/admin/FlagBadges";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

type Props = { params: Promise<{ userId: string; weekId: string }> };

export default async function AdminViewReportPage({ params }: Props) {
  const session = await auth();
  if (!session?.user || (session.user as { role: string }).role !== "admin") {
    redirect("/");
  }

  const { userId, weekId } = await params;
  if (!isValidWeekId(weekId)) notFound();

  const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!user) notFound();

  let markdown = "";
  try {
    markdown = await readFile(buildReportPath(user.name, weekId));
  } catch {
    notFound();
  }

  const report = parseReport(markdown);

  return (
    <PageShell maxWidth="3xl">
      <PageHeader
        title={user.name}
        subtitle={weekId}
        actions={
          <div className="flex items-center gap-1">
            <ThemeToggle />
            <LinkButton href={`/admin/recap?week=${weekId}`} variant="ghost" size="sm">← Recap</LinkButton>
          </div>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-1 text-sm text-muted-foreground">{user.email}</span>
        {report && (
          <>
            <HealthPill value={report.healthIndicator} />
            <FlagBadges escalationCount={report.escalations.length} incidentCount={report.productionHealth.length} />
          </>
        )}
      </div>

      <article className="prose prose-sm max-w-none rounded-2xl border border-border bg-card p-6 sm:p-8 dark:prose-invert prose-headings:font-semibold prose-headings:tracking-tight">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{markdown}</ReactMarkdown>
      </article>
    </PageShell>
  );
}
