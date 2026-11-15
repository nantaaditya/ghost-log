"use client";

import { useState } from "react";
import { Megaphone, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { LinkButton } from "@/components/ui/link-button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { PageShell } from "@/components/layout/PageShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import AdminNav from "@/components/admin/AdminNav";
import AnnouncementRow from "@/components/announcement/AnnouncementRow";
import type { Announcement } from "@/lib/db/schema";

type Props = { initialAnnouncements: Announcement[] };

export default function AnnouncementsClient({ initialAnnouncements }: Props) {
  const [announcements, setAnnouncements] = useState(initialAnnouncements);
  const [deleteTarget, setDeleteTarget] = useState<Announcement | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  async function handleTogglePublish(a: Announcement) {
    const newStatus = a.status === "published" ? "draft" : "published";
    setTogglingId(a.id);
    try {
      const res = await fetch(`/api/admin/announcements/${a.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error ?? "Failed");
      setAnnouncements((prev) => prev.map((item) => (item.id === a.id ? (json.data as Announcement) : item)));
      toast.success(newStatus === "published" ? "Published" : "Moved to draft");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed");
    } finally {
      setTogglingId(null);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeletingId(deleteTarget.id);
    try {
      const res = await fetch(`/api/admin/announcements/${deleteTarget.id}`, { method: "DELETE" });
      const json = await res.json();
      if (!json.success) throw new Error(json.error ?? "Failed");
      setAnnouncements((prev) => prev.filter((a) => a.id !== deleteTarget.id));
      setDeleteTarget(null);
      toast.success("Announcement deleted");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed");
    } finally {
      setDeletingId(null);
    }
  }

  const liveCount = announcements.filter((a) => a.status === "published").length;

  return (
    <PageShell maxWidth="4xl">
      <PageHeader
        title="Announcements"
        actions={
          <div className="flex items-center gap-1">
            <ThemeToggle />
            <LinkButton href="/admin/announcements/new" size="sm">
              <Plus />
              New announcement
            </LinkButton>
          </div>
        }
      />
      <AdminNav current="announcements" />

      {announcements.length === 0 ? (
        <EmptyState
          icon={<Megaphone className="h-5 w-5" />}
          title="No announcements yet"
          description="Write an update and it shows at the top of every member's dashboard once it is published."
          action={
            <LinkButton href="/admin/announcements/new" variant="outline" size="sm">
              <Plus />
              Create your first
            </LinkButton>
          }
        />
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            <span className="font-mono tabular-nums">{announcements.length}</span> total ·{" "}
            <span className="font-mono tabular-nums">{liveCount}</span> published
          </p>
          <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
            {announcements.map((a) => (
              <AnnouncementRow
                key={a.id}
                announcement={a}
                toggling={togglingId === a.id}
                onTogglePublish={handleTogglePublish}
                onDelete={setDeleteTarget}
              />
            ))}
          </ul>
        </>
      )}

      <Dialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete Announcement</DialogTitle>
          </DialogHeader>
          <p className="text-[0.85rem] text-muted-foreground">
            Delete &ldquo;{deleteTarget?.title}&rdquo;? This cannot be undone.
          </p>
          <DialogFooter showCloseButton>
            <Button variant="destructive" loading={deletingId === deleteTarget?.id} onClick={handleDelete}>
              {deletingId ? "Deleting…" : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageShell>
  );
}
