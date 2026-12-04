"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { ACK_COOKIE, ackCookie, addAck, parseAck, splitByAck } from "@/lib/announcement/ack";
import type { Announcement } from "@/lib/db/schema";
import AnnouncementBanner from "./AnnouncementBanner";
import AnnouncementCard from "./AnnouncementCard";
import AnnouncementComments from "./AnnouncementComments";

const EARLIER_SHOWN = 4;

type State = {
  currentUserId: string;
  isAdmin: boolean;
  fresh: Announcement[];
  earlier: Announcement[];
  gotIt: (announcement: Announcement) => void;
  read: (announcement: Announcement) => void;
};

const Context = createContext<State | null>(null);

function useAnnouncements(): State {
  const state = useContext(Context);
  if (!state) throw new Error("Announcements must be inside AnnouncementsProvider");
  return state;
}

function readCookie(): string[] {
  if (typeof document === "undefined") return [];
  const entry = document.cookie.split("; ").find((part) => part.startsWith(`${ACK_COOKIE}=`));
  return parseAck(entry?.slice(ACK_COOKIE.length + 1));
}

type ProviderProps = {
  announcements: Announcement[];
  acknowledged: string[];
  currentUserId: string;
  isAdmin: boolean;
  children: React.ReactNode;
};

/** Shared by the band at the top of the page and the quiet list further down, which are far apart in the layout. */
export function AnnouncementsProvider({ announcements, acknowledged, currentUserId, isAdmin, children }: ProviderProps) {
  // Going back to this page can replay older server data, so what the browser remembers is merged in.
  const [ids, setIds] = useState(() => [...new Set([...acknowledged, ...readCookie()])]);
  const [openId, setOpenId] = useState<string | null>(null);
  const touched = useRef(false);

  useEffect(() => {
    if (touched.current) document.cookie = ackCookie(ids);
  }, [ids]);

  function change(next: (previous: string[]) => string[]) {
    touched.current = true;
    setIds(next);
  }

  function gotIt({ id, title }: Announcement) {
    change((previous) => addAck(previous, id));
    toast("Marked as read", {
      description: title,
      action: { label: "Undo", onClick: () => change((previous) => previous.filter((other) => other !== id)) },
    });
  }

  const open = announcements.find((announcement) => announcement.id === openId);

  return (
    <Context.Provider value={{ ...splitByAck(announcements, ids), currentUserId, isAdmin, gotIt, read: (a) => setOpenId(a.id) }}>
      {children}
      {open && (
        <Dialog open onOpenChange={(next) => !next && setOpenId(null)}>
          <DialogContent className="block max-h-[90dvh] overflow-y-auto overscroll-contain p-2 pt-12 sm:max-w-2xl">
            <DialogTitle className="sr-only">{open.title}</DialogTitle>
            <AnnouncementCard
              announcement={open}
              footer={<AnnouncementComments announcementId={open.id} currentUserId={currentUserId} isAdmin={isAdmin} />}
            />
          </DialogContent>
        </Dialog>
      )}
    </Context.Provider>
  );
}

function dateOf({ publishedAt }: Announcement): string {
  return publishedAt ? new Date(publishedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "";
}

const ACTION = "inline-flex min-h-11 items-center rounded-full text-[0.85rem] font-semibold transition-transform active:scale-95";

/** Unread announcements, in full and above everything else, until each is acknowledged. */
export function NewAnnouncements() {
  const { fresh, gotIt, currentUserId, isAdmin } = useAnnouncements();
  if (fresh.length === 0) return null;

  return (
    <section aria-label="New announcements" className="space-y-2">
      <h2 className="text-sm font-bold">New for you · {fresh.length}</h2>
      <AnnouncementBanner announcements={fresh} currentUserId={currentUserId} isAdmin={isAdmin} onGotIt={gotIt} />
    </section>
  );
}

export function EarlierAnnouncements() {
  const { earlier, read } = useAnnouncements();
  const [all, setAll] = useState(false);
  if (earlier.length === 0) return null;
  const shown = all ? earlier : earlier.slice(0, EARLIER_SHOWN);

  return (
    <section aria-label="Earlier announcements" className="space-y-3">
      <h2 className="text-base font-bold tracking-tight">Earlier announcements</h2>
      <ul className="surface divide-y divide-border overflow-hidden">
        {shown.map((announcement) => (
          <li key={announcement.id}>
            <button
              type="button"
              onClick={() => read(announcement)}
              aria-label={`Read: ${announcement.title}`}
              className="block w-full px-4 py-3 text-left transition-colors hover:bg-muted active:bg-muted"
            >
              <h3 className="text-[0.9rem] leading-snug font-semibold">{announcement.title}</h3>
              <span className="text-[0.75rem] text-muted-foreground">{dateOf(announcement)}</span>
            </button>
          </li>
        ))}
      </ul>
      {!all && earlier.length > EARLIER_SHOWN && (
        <button type="button" onClick={() => setAll(true)} className={`${ACTION} px-3 text-primary`}>
          Show all {earlier.length}
        </button>
      )}
    </section>
  );
}
