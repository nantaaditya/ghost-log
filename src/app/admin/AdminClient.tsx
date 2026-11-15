"use client";

import { useState } from "react";
import { toast } from "sonner";
import InviteForm from "@/components/admin/InviteForm";
import MemberRow from "@/components/admin/MemberRow";
import OneDriveCard from "@/components/admin/OneDriveCard";
import type { User } from "@/lib/db/schema";

type ReportRow = {
  id: string; weekId: string; status: string;
  submittedAt: Date | null; updatedAt: Date;
  userId: string; userName: string; userEmail: string;
};

type Props = {
  users: User[];
  recentReports: ReportRow[];
  onedriveConnected: boolean;
  onedriveStatus?: string;
};

/** Add or remove one id from a set held in state, without mutating the old set. */
function withId(set: Set<string>, id: string): Set<string> {
  return new Set(set).add(id);
}
function withoutId(set: Set<string>, id: string): Set<string> {
  const next = new Set(set);
  next.delete(id);
  return next;
}

export default function AdminClient({ users: initialUsers, recentReports, onedriveConnected, onedriveStatus }: Props) {
  const [users, setUsers] = useState(initialUsers);
  const [togglingIds, setTogglingIds] = useState<Set<string>>(new Set());
  const [resendingIds, setResendingIds] = useState<Set<string>>(new Set());
  const [connectingOnedrive, setConnectingOnedrive] = useState(false);

  function handleConnectOnedrive() {
    setConnectingOnedrive(true);
    window.location.href = "/api/onedrive/connect";
    setTimeout(() => setConnectingOnedrive(false), 5000);
  }

  const reportsByUser = recentReports.reduce<Record<string, ReportRow[]>>((acc, r) => {
    if (!acc[r.userId]) acc[r.userId] = [];
    acc[r.userId].push(r);
    return acc;
  }, {});

  async function sendEmailAction(userId: string, path: "resend-invite" | "resend-reset", success: string) {
    setResendingIds((prev) => withId(prev, userId));
    try {
      const res = await fetch(`/api/admin/users/${userId}/${path}`, { method: "POST" });
      const json = await res.json();
      if (json.success) toast.success(success);
      else toast.error(json.error ?? "Failed");
    } catch {
      toast.error("Network error");
    } finally {
      setResendingIds((prev) => withoutId(prev, userId));
    }
  }

  async function toggleStatus(userId: string, currentStatus: string) {
    const newStatus = currentStatus === "active" ? "inactive" : "active";
    setTogglingIds((prev) => withId(prev, userId));
    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      const json = await res.json();
      if (json.success) {
        setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, status: newStatus as User["status"] } : u)));
        toast.success(newStatus === "active" ? "User activated" : "User deactivated");
      } else {
        toast.error("Failed to update user");
      }
    } catch {
      toast.error("Network error");
    } finally {
      setTogglingIds((prev) => withoutId(prev, userId));
    }
  }

  return (
    <>
      <div className="grid gap-5 lg:grid-cols-2">
        <OneDriveCard
          connected={onedriveConnected}
          status={onedriveStatus}
          connecting={connectingOnedrive}
          onConnect={handleConnectOnedrive}
        />
        <InviteForm />
      </div>

      <section aria-label="Team members" className="space-y-3">
        <h2 className="flex items-baseline gap-2 text-[0.9rem] font-semibold tracking-tight">
          Team members
          <span className="font-mono text-xs font-normal tabular-nums text-muted-foreground">{users.length}</span>
        </h2>
        <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
          {users.map((user) => (
            <MemberRow
              key={user.id}
              user={user}
              reports={reportsByUser[user.id] ?? []}
              resending={resendingIds.has(user.id)}
              toggling={togglingIds.has(user.id)}
              onResendInvite={(id) => sendEmailAction(id, "resend-invite", "Invite resent")}
              onResetPassword={(id) => sendEmailAction(id, "resend-reset", "Password reset sent")}
              onToggleStatus={toggleStatus}
            />
          ))}
        </ul>
      </section>
    </>
  );
}
