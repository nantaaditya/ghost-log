import Link from "next/link";
import { Mail, KeyRound, ShieldBan, ShieldCheck, History } from "lucide-react";
import { Button } from "@/components/ui/button";
import { WeekCode } from "@/components/ui/week-code";
import { cn } from "@/lib/utils";
import type { User } from "@/lib/db/schema";
import MemberStatus from "./MemberStatus";

export interface MemberReport {
  id: string;
  weekId: string;
  status: string;
  submittedAt: Date | null;
  userId: string;
}

interface MemberRowProps {
  user: User;
  reports: readonly MemberReport[];
  /** An invite or reset email is being sent for this member. */
  resending: boolean;
  /** This member is being activated or deactivated. */
  toggling: boolean;
  onResendInvite: (userId: string) => void;
  onResetPassword: (userId: string) => void;
  onToggleStatus: (userId: string, currentStatus: string) => void;
}

function initials(name: string): string {
  return name
    .split(" ")
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
}

function formatDay(date: Date): string {
  return new Date(date).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

const CHIP = "inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-border px-2.5 text-xs";

export default function MemberRow({
  user,
  reports,
  resending,
  toggling,
  onResendInvite,
  onResetPassword,
  onToggleStatus,
}: MemberRowProps) {
  const isMember = user.role !== "admin";

  return (
    <li className="space-y-3 px-5 py-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <span
            aria-hidden="true"
            className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-[0.7rem] font-semibold"
          >
            {initials(user.name)}
          </span>
          <div className="min-w-0">
            <p className="truncate text-[0.9rem] font-medium">{user.name}</p>
            <p className="truncate text-xs text-muted-foreground">{user.email}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <MemberStatus status={user.status} />
          {isMember && user.status === "pending" && (
            <Button size="sm" variant="ghost" loading={resending} onClick={() => onResendInvite(user.id)}>
              <Mail />
              Resend invite
            </Button>
          )}
          {isMember && user.status === "active" && (
            <Button size="sm" variant="ghost" loading={resending} onClick={() => onResetPassword(user.id)}>
              <KeyRound />
              Send reset
            </Button>
          )}
          {isMember && user.status !== "pending" && (
            <Button
              size="sm"
              variant="ghost"
              loading={toggling}
              onClick={() => onToggleStatus(user.id, user.status)}
              className={user.status === "active" ? "text-destructive hover:text-destructive" : undefined}
            >
              {user.status === "active" ? (
                <>
                  <ShieldBan />
                  Deactivate
                </>
              ) : (
                <>
                  <ShieldCheck />
                  Activate
                </>
              )}
            </Button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 sm:pl-12">
        {reports.length === 0 ? (
          <p className="text-xs text-muted-foreground">No reports this month</p>
        ) : (
          reports.map((report) =>
            report.status === "submitted" ? (
              <Link
                key={report.id}
                href={`/admin/reports/${report.userId}/${report.weekId}`}
                className={cn(CHIP, "transition-colors hover:bg-muted")}
              >
                <span aria-hidden="true" className="size-1.5 rounded-full bg-primary" />
                <WeekCode weekId={report.weekId} />
                {report.submittedAt && <span className="text-muted-foreground">{formatDay(report.submittedAt)}</span>}
              </Link>
            ) : (
              <span key={report.id} className={cn(CHIP, "border-dashed text-muted-foreground")}>
                <span aria-hidden="true" className="size-1.5 rounded-full bg-accent" />
                <WeekCode weekId={report.weekId} />
                <span>draft</span>
              </span>
            ),
          )
        )}
        <Link
          href={`/admin/members/${user.id}`}
          className="inline-flex min-h-8 items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <History aria-hidden="true" className="size-3.5" />
          History
        </Link>
      </div>
    </li>
  );
}
