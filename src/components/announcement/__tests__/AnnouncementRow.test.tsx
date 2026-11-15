// @vitest-environment jsdom
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";

import AnnouncementRow from "../AnnouncementRow";
import type { Announcement } from "@/lib/db/schema";

const make = (over: Partial<Announcement> = {}): Announcement =>
  ({
    id: "a1",
    title: "Office closed Friday",
    body: "Please plan around the closure.",
    status: "draft",
    imageData: null,
    imageAlt: null,
    imageDisplayMode: "contain",
    publishedAt: null,
    expiresAt: null,
    createdAt: new Date("2026-10-01"),
    updatedAt: new Date("2026-10-01"),
    ...over,
  }) as Announcement;

function setup(over: Partial<Announcement> = {}, props: Partial<React.ComponentProps<typeof AnnouncementRow>> = {}) {
  const handlers = { onTogglePublish: vi.fn(), onDelete: vi.fn() };
  const announcement = make(over);
  const view = render(
    <ul>
      <AnnouncementRow announcement={announcement} toggling={false} {...handlers} {...props} />
    </ul>,
  );
  return { ...handlers, announcement, ...view, user: userEvent.setup() };
}

describe("AnnouncementRow", () => {
  it("shows the title and an excerpt of the body", () => {
    setup();
    expect(screen.getByText("Office closed Friday")).toBeVisible();
    expect(screen.getByText("Please plan around the closure.")).toBeVisible();
  });

  it("says in words whether it is a draft or published", () => {
    const { unmount } = setup({ status: "draft" });
    expect(screen.getByText("Draft")).toBeVisible();
    unmount();
    setup({ status: "published", publishedAt: new Date("2026-10-20T12:00:00Z") });
    expect(screen.getByText("Published")).toBeVisible();
  });

  it("shows when it was published and when it expires", () => {
    setup({
      status: "published",
      publishedAt: new Date("2026-10-20T12:00:00Z"),
      expiresAt: new Date("2026-12-01T12:00:00Z"),
    });
    expect(screen.getByText(/published oct 20, 2026/i)).toBeVisible();
    expect(screen.getByText(/expires dec 1, 2026/i)).toBeVisible();
  });

  it("shows the expiry in the amber text colour made for reading, not faded amber", () => {
    setup({ status: "published", publishedAt: new Date("2026-10-20T12:00:00Z"), expiresAt: new Date("2026-12-01T12:00:00Z") });
    const expiry = screen.getByText(/expires dec 1, 2026/i);
    expect(expiry).toHaveClass("text-accent-ink");
    expect(expiry.className).not.toMatch(/amber/);
  });

  it("shows the thumbnail with its alt text, and none when there is no image", () => {
    const { unmount } = setup({ imageData: "data:image/webp;base64,AAAA", imageAlt: "A sign on a door" });
    expect(screen.getByRole("img", { name: "A sign on a door" })).toBeVisible();
    unmount();
    setup();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  it("falls back to the title as the thumbnail's alt text", () => {
    setup({ imageData: "data:image/webp;base64,AAAA", imageAlt: null });
    expect(screen.getByRole("img", { name: "Office closed Friday" })).toBeVisible();
  });

  it("links Edit to the editor", () => {
    setup();
    expect(screen.getByRole("link", { name: /edit/i })).toHaveAttribute("href", "/admin/announcements/a1/edit");
  });

  it("hands the announcement to the publish and delete handlers", async () => {
    const { onTogglePublish, onDelete, announcement, user } = setup();
    await user.click(screen.getByRole("button", { name: /^publish/i }));
    expect(onTogglePublish).toHaveBeenCalledWith(announcement);
    await user.click(screen.getByRole("button", { name: /^delete/i }));
    expect(onDelete).toHaveBeenCalledWith(announcement);
  });

  it("offers Unpublish for a published announcement", () => {
    setup({ status: "published", publishedAt: new Date("2026-10-20T12:00:00Z") });
    expect(screen.getByRole("button", { name: /^unpublish/i })).toBeVisible();
    expect(screen.queryByRole("button", { name: /^publish/i })).not.toBeInTheDocument();
  });

  it("disables the publish control while it is working", () => {
    setup({}, { toggling: true });
    expect(screen.getByRole("button", { name: /^publish/i })).toBeDisabled();
  });

  it("uses no faded text, and does not fade the destructive action", () => {
    const { container } = setup({ status: "published", publishedAt: new Date("2026-10-20T12:00:00Z") });
    expect(container.innerHTML).not.toMatch(/text-muted-foreground\/\d+/);
    expect(container.innerHTML).not.toMatch(/text-destructive\/\d+/);
  });
});
