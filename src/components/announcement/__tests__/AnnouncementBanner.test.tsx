// @vitest-environment jsdom
import { describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";

// The comments widget fetches on mount; it has its own concerns and tests.
vi.mock("../AnnouncementComments", () => ({
  default: ({ announcementId }: { announcementId: string }) => <div data-testid="comments">{announcementId}</div>,
}));

import AnnouncementBanner from "../AnnouncementBanner";
import type { Announcement } from "@/lib/db/schema";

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

/** The announcement on screen: the others sit beside it, marked inert. */
const current = () => within(screen.getAllByTestId("announcement-slide").find((s) => !s.hasAttribute("inert"))!);

function setup(count: number) {
  const user = userEvent.setup();
  const items = Array.from({ length: count }, (_, i) => make(i + 1));
  const view = render(<AnnouncementBanner announcements={items} currentUserId="u1" isAdmin={false} />);
  return { user, ...view };
}

describe("AnnouncementBanner", () => {
  it("renders nothing when there are no announcements", () => {
    const { container } = setup(0);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows a single announcement with no pagination", () => {
    setup(1);
    expect(screen.getByRole("heading", { name: "Announcement title 1" })).toBeVisible();
    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
    expect(screen.queryByText(/ of /)).not.toBeInTheDocument();
  });

  it("passes the visible announcement's id to its comments", () => {
    setup(2);
    expect(current().getByTestId("comments")).toHaveTextContent("a1");
  });
});

describe("AnnouncementBanner: several announcements", () => {
  it("says where you are, in words", () => {
    setup(3);
    expect(current().getByText("1 of 3")).toBeVisible();
  });

  it("moves forward and back with Next and Previous", async () => {
    const { user } = setup(3);
    await user.click(screen.getByRole("button", { name: /next announcement/i }));
    expect(current().getByRole("heading", { name: "Announcement title 2" })).toBeVisible();
    expect(current().getByText("2 of 3")).toBeVisible();
    expect(current().getByTestId("comments")).toHaveTextContent("a2");
    await user.click(screen.getByRole("button", { name: /previous announcement/i }));
    expect(current().getByRole("heading", { name: "Announcement title 1" })).toBeVisible();
  });

  it("disables Previous on the first and Next on the last", async () => {
    const { user } = setup(2);
    expect(screen.getByRole("button", { name: /previous announcement/i })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: /next announcement/i }));
    expect(screen.getByRole("button", { name: /next announcement/i })).toBeDisabled();
  });

  it("lets you jump straight to one, and marks the current one", async () => {
    const { user } = setup(3);
    await user.click(screen.getByRole("button", { name: "Announcement 3" }));
    expect(current().getByRole("heading", { name: "Announcement title 3" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Announcement 3" })).toHaveAttribute("aria-current", "true");
    expect(screen.getByRole("button", { name: "Announcement 1" })).not.toHaveAttribute("aria-current");
  });

  it("gives every page button a hit area a thumb can find, not just a 4px dot", () => {
    setup(3);
    for (const name of ["Announcement 1", "Announcement 2", "Announcement 3"]) {
      expect(screen.getByRole("button", { name }).className).toMatch(/size-(8|9|10|11)|min-h-(8|9|10|11)/);
    }
  });

  it("keeps Previous and Next comfortable tap targets and nothing faded", () => {
    const { container } = setup(2);
    expect(screen.getByRole("button", { name: /next announcement/i }).className).toContain("min-h-11");
    expect(container.innerHTML).not.toMatch(/text-muted-foreground\/\d+/);
  });
});
