// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";

vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }) }));
vi.mock("@/components/theme/ThemeToggle", () => ({ ThemeToggle: () => null }));

import { toast } from "sonner";
import AnnouncementsClient from "../AnnouncementsClient";
import type { Announcement } from "@/lib/db/schema";

/**
 * Characterisation of the announcements list: publish, unpublish and delete, and what the list shows.
 * Written against the screen before its redesign; the markup may change, these must not.
 */

const make = (over: Partial<Announcement> & Pick<Announcement, "id" | "title">): Announcement =>
  ({
    body: "Body text for the announcement.",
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

const DRAFT = make({ id: "a1", title: "Office closed Friday", status: "draft" });
const LIVE = make({
  id: "a2",
  title: "New release process",
  status: "published",
  publishedAt: new Date("2026-10-20T09:00:00Z"),
  expiresAt: new Date("2026-12-01T09:00:00Z"),
});

const fetchMock = vi.fn();

function setup(items: Announcement[] = [DRAFT, LIVE]) {
  const user = userEvent.setup();
  render(<AnnouncementsClient initialAnnouncements={items} />);
  return user;
}

function reply(body: Record<string, unknown>) {
  fetchMock.mockResolvedValueOnce({ json: async () => body });
}

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  vi.mocked(toast.success).mockClear();
  vi.mocked(toast.error).mockClear();
});

describe("AnnouncementsClient: the list", () => {
  it("shows every announcement's title and an excerpt of its body", () => {
    setup();
    expect(screen.getByText("Office closed Friday")).toBeVisible();
    expect(screen.getByText("New release process")).toBeVisible();
    expect(screen.getAllByText("Body text for the announcement.")).toHaveLength(2);
  });

  it("links each announcement to its editor, and offers a way to write a new one", () => {
    const { container } = render(<AnnouncementsClient initialAnnouncements={[DRAFT]} />);
    expect(container.querySelector('a[href="/admin/announcements/a1/edit"]')).not.toBeNull();
    expect(container.querySelector('a[href="/admin/announcements/new"]')).not.toBeNull();
  });

  it("says so, and offers to create one, when there are none", () => {
    const { container } = render(<AnnouncementsClient initialAnnouncements={[]} />);
    expect(screen.getByText(/no announcements yet/i)).toBeVisible();
    expect(container.querySelectorAll('a[href="/admin/announcements/new"]').length).toBeGreaterThan(0);
  });

  it("offers Publish for a draft and Unpublish for a live one", () => {
    setup();
    expect(screen.getAllByRole("button", { name: /^publish/i })).toHaveLength(1);
    expect(screen.getAllByRole("button", { name: /^unpublish/i })).toHaveLength(1);
  });
});

describe("AnnouncementsClient: publishing", () => {
  it("publishes a draft and swaps in what the server returns", async () => {
    reply({ success: true, data: { ...DRAFT, status: "published", publishedAt: new Date("2026-11-01") } });
    const user = setup([DRAFT]);
    await user.click(screen.getByRole("button", { name: /^publish/i }));

    expect(fetchMock).toHaveBeenCalledWith("/api/admin/announcements/a1", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "published" }),
    });
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Published"));
    expect(await screen.findByRole("button", { name: /^unpublish/i })).toBeVisible();
  });

  it("moves a live announcement back to draft", async () => {
    reply({ success: true, data: { ...LIVE, status: "draft" } });
    const user = setup([LIVE]);
    await user.click(screen.getByRole("button", { name: /^unpublish/i }));

    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ status: "draft" });
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Moved to draft"));
    expect(await screen.findByRole("button", { name: /^publish/i })).toBeVisible();
  });

  it("shows the server's reason and changes nothing when it refuses", async () => {
    reply({ success: false, error: "Not allowed" });
    const user = setup([DRAFT]);
    await user.click(screen.getByRole("button", { name: /^publish/i }));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Not allowed"));
    expect(screen.getByRole("button", { name: /^publish/i })).toBeVisible();
  });
});

describe("AnnouncementsClient: deleting", () => {
  it("asks first, naming the announcement, and does nothing until confirmed", async () => {
    const user = setup([DRAFT]);
    await user.click(screen.getByRole("button", { name: /^delete/i }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText(/Office closed Friday/)).toBeVisible();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("deletes after confirmation and removes the announcement from the list", async () => {
    reply({ success: true });
    const user = setup([DRAFT, LIVE]);
    await user.click(screen.getAllByRole("button", { name: /^delete/i })[0]);
    const dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: /^delete/i }));

    expect(fetchMock).toHaveBeenCalledWith("/api/admin/announcements/a1", { method: "DELETE" });
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Announcement deleted"));
    await waitFor(() => expect(screen.queryByText("Office closed Friday")).not.toBeInTheDocument());
    expect(screen.getByText("New release process")).toBeVisible();
  });

  it("keeps the announcement and says why when the delete fails", async () => {
    reply({ success: false, error: "Could not delete" });
    const user = setup([DRAFT]);
    await user.click(screen.getByRole("button", { name: /^delete/i }));
    const dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: /^delete/i }));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Could not delete"));
    expect(screen.getByText("Office closed Friday")).toBeVisible();
  });
});
