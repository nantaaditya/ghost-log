// @vitest-environment jsdom
import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";

vi.mock("../AnnouncementComments", () => ({
  default: ({ announcementId }: { announcementId: string }) => <button type="button">comments {announcementId}</button>,
}));

import AnnouncementBanner from "../AnnouncementBanner";
import type { Announcement } from "@/lib/db/schema";

/** The swipeable carousel. The browser does the swiping; jsdom has no layout, so scroll positions are faked. */

const make = (n: number): Announcement =>
  ({
    id: `a${n}`,
    title: `Announcement title ${n}`,
    body: `Body ${n}`,
    status: "published",
    imageData: null,
    imageAlt: null,
    imageDisplayMode: "contain",
    publishedAt: new Date("2026-10-20T12:00:00Z"),
    expiresAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  }) as Announcement;

function setup(count: number) {
  const user = userEvent.setup();
  const items = Array.from({ length: count }, (_, i) => make(i + 1));
  render(<AnnouncementBanner announcements={items} currentUserId="u1" isAdmin={false} />);
  return { user };
}

const status = () => screen.getByRole("status");
const slides = () => screen.getAllByTestId("announcement-slide");

function scrollTrackTo(left: number) {
  const track = screen.getByTestId("announcement-track");
  Object.defineProperty(track, "clientWidth", { configurable: true, value: 300 });
  Object.defineProperty(track, "scrollLeft", { configurable: true, writable: true, value: left });
  fireEvent.scroll(track);
  return track;
}

describe("AnnouncementBanner: swipeable", () => {
  it("is announced as a carousel when there is more than one", () => {
    setup(2);
    expect(screen.getByRole("region", { name: "Announcements" })).toHaveAttribute("aria-roledescription", "carousel");
  });

  it("uses the browser's own snapping scroller, so it tracks the finger and keeps momentum", () => {
    setup(2);
    const track = screen.getByTestId("announcement-track");
    for (const name of ["overflow-x-auto", "snap-x", "snap-mandatory", "overscroll-x-contain"]) {
      expect(track).toHaveClass(name);
    }
    expect(slides()).toHaveLength(2);
    for (const slide of slides()) expect(slide).toHaveClass("snap-always");
  });

  it("keeps off-screen announcements out of reach of Tab and screen readers", () => {
    setup(3);
    expect(slides().map((slide) => slide.hasAttribute("inert"))).toEqual([false, true, true]);
  });

  it("follows a swipe: where the scroller rests is the current announcement", () => {
    setup(3);
    scrollTrackTo(600);
    expect(status()).toHaveTextContent("Announcement 3 of 3: Announcement title 3");
    expect(screen.getByRole("button", { name: "Announcement 3" })).toHaveAttribute("aria-current", "true");
  });

  it("does not flicker through the ones in between while a jump is scrolling", async () => {
    const { user } = setup(3);
    await user.click(screen.getByRole("button", { name: "Announcement 3" }));
    scrollTrackTo(300);
    expect(status()).toHaveTextContent("Announcement 3 of 3");
  });

  it("lets a finger interrupt a jump and take over", async () => {
    const { user } = setup(3);
    await user.click(screen.getByRole("button", { name: "Announcement 3" }));
    fireEvent.pointerDown(screen.getByTestId("announcement-track"));
    scrollTrackTo(300);
    expect(status()).toHaveTextContent("Announcement 2 of 3");
  });

  it("scrolls the track when a button moves it", async () => {
    const { user } = setup(2);
    const track = scrollTrackTo(0);
    const scrollTo = vi.fn();
    track.scrollTo = scrollTo;
    await user.click(screen.getByRole("button", { name: /next announcement/i }));
    expect(scrollTo).toHaveBeenCalledWith({ left: 300, behavior: "smooth" });
  });

  it("jumps without sliding for someone who asks for less motion", async () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    const { user } = setup(2);
    const track = scrollTrackTo(0);
    const scrollTo = vi.fn();
    track.scrollTo = scrollTo;
    await user.click(screen.getByRole("button", { name: /next announcement/i }));
    expect(scrollTo).toHaveBeenCalledWith({ left: 300, behavior: "auto" });
    vi.unstubAllGlobals();
  });

  it("moves with the arrow keys and stops at both ends", async () => {
    const { user } = setup(2);
    screen.getByTestId("announcement-track").focus();
    await user.keyboard("{ArrowLeft}");
    expect(status()).toHaveTextContent("Announcement 1 of 2");
    await user.keyboard("{ArrowRight}{ArrowRight}");
    expect(status()).toHaveTextContent("Announcement 2 of 2");
  });

  it("keeps focus in the carousel when an arrow key moves away from the focused card", async () => {
    const { user } = setup(2);
    screen.getByRole("button", { name: "comments a1" }).focus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByTestId("announcement-track")).toHaveFocus();
  });

  it("keeps focus on Next after moving", async () => {
    const { user } = setup(3);
    const next = screen.getByRole("button", { name: /next announcement/i });
    await user.click(next);
    expect(next).toHaveFocus();
  });

  it("loads comments only for the current announcement and its neighbours", () => {
    setup(5);
    expect(screen.getAllByText(/^comments a/).map((n) => n.textContent)).toEqual(["comments a1", "comments a2"]);
  });

  it("is a plain card when there is only one", () => {
    setup(1);
    expect(screen.queryByRole("region", { name: "Announcements" })).not.toBeInTheDocument();
    expect(screen.queryByTestId("announcement-track")).not.toBeInTheDocument();
  });
});
