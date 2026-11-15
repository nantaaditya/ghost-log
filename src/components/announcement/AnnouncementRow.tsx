import { Eye, EyeOff, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LinkButton } from "@/components/ui/link-button";
import { cn } from "@/lib/utils";
import type { Announcement } from "@/lib/db/schema";

interface AnnouncementRowProps {
  announcement: Announcement;
  /** A publish or unpublish request for this announcement is in flight. */
  toggling: boolean;
  onTogglePublish: (announcement: Announcement) => void;
  onDelete: (announcement: Announcement) => void;
}

function formatDate(date: Date | string): string {
  return new Date(date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export default function AnnouncementRow({ announcement: a, toggling, onTogglePublish, onDelete }: AnnouncementRowProps) {
  const published = a.status === "published";

  return (
    <li className="space-y-3 px-5 py-4">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 space-y-1.5">
          <h3 className="text-[0.95rem] font-semibold leading-snug tracking-tight">{a.title}</h3>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            <span
              className={cn(
                "inline-flex h-6 items-center rounded-md px-2 text-[0.72rem] font-medium",
                published ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground",
              )}
            >
              {published ? "Published" : "Draft"}
            </span>
            {a.publishedAt && <span>Published {formatDate(a.publishedAt)}</span>}
            {a.expiresAt && <span className="font-medium text-accent-ink">Expires {formatDate(a.expiresAt)}</span>}
          </div>
        </div>

        {a.imageData && (
          <div
            className={cn(
              "size-14 shrink-0 overflow-hidden rounded-xl border border-border",
              a.imageDisplayMode === "cover" ? "" : "bg-muted",
            )}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- a data: URI produced by the editor's crop, not an optimizable remote asset */}
            <img
              src={a.imageData}
              alt={a.imageAlt ?? a.title}
              className={cn("size-full", a.imageDisplayMode === "cover" ? "object-cover" : "object-contain")}
            />
          </div>
        )}
      </div>

      <p className="line-clamp-2 text-[0.85rem] leading-relaxed text-muted-foreground">{a.body}</p>

      <div className="flex flex-wrap gap-1.5">
        <LinkButton href={`/admin/announcements/${a.id}/edit`} size="sm" variant="ghost">
          <Pencil />
          Edit
        </LinkButton>
        <Button size="sm" variant="ghost" loading={toggling} onClick={() => onTogglePublish(a)}>
          {published ? (
            <>
              <EyeOff />
              Unpublish
            </>
          ) : (
            <>
              <Eye />
              Publish
            </>
          )}
        </Button>
        <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive" onClick={() => onDelete(a)}>
          <Trash2 />
          Delete
        </Button>
      </div>
    </li>
  );
}
