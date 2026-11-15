// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";

vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }) }));

import { toast } from "sonner";
import AnnouncementComments from "../AnnouncementComments";

/**
 * Characterisation of the comments widget (count, open, post, delete) plus its accessibility.
 * The behaviour tests were written against the widget before its redesign and must keep passing.
 */

type FakeComment = { id: string; userId: string; authorName: string; body: string; createdAt: string };

const MINE: FakeComment = { id: "c1", userId: "me", authorName: "Rina", body: "Great news", createdAt: "2026-10-20T09:00:00Z" };
const THEIRS: FakeComment = { id: "c2", userId: "other", authorName: "Bob", body: "Thanks for sharing", createdAt: "2026-10-20T10:00:00Z" };

const fetchMock = vi.fn();
let stored: FakeComment[] = [];

function route() {
  fetchMock.mockImplementation(async (url: string, init?: { method?: string; body?: string }) => {
    const method = init?.method ?? "GET";
    if (method === "GET") return { json: async () => ({ success: true, data: stored }) };
    if (method === "POST") {
      const created = { id: "c9", userId: "me", authorName: "Rina", body: JSON.parse(init!.body!).body, createdAt: "2026-10-21T09:00:00Z" };
      return { json: async () => ({ success: true, data: created }) };
    }
    if (method === "DELETE") return { json: async () => ({ success: true }) };
    throw new Error(`unexpected ${method} ${url}`);
  });
}

function setup(over: Partial<React.ComponentProps<typeof AnnouncementComments>> = {}) {
  const user = userEvent.setup();
  render(<AnnouncementComments announcementId="a1" currentUserId="me" isAdmin={false} {...over} />);
  return user;
}

async function open(user: ReturnType<typeof userEvent.setup>) {
  await user.click(await screen.findByRole("button", { name: /comments?$/i }));
  return screen.findByRole("dialog");
}

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  vi.mocked(toast.error).mockClear();
  stored = [MINE, THEIRS];
  route();
});

describe("AnnouncementComments: the count", () => {
  it("says how many comments there are, with the right plural", async () => {
    setup();
    expect(await screen.findByRole("button", { name: "2 comments" })).toBeVisible();
  });

  it("uses the singular for one and 'comments' for none", async () => {
    stored = [MINE];
    const { unmount } = render(<AnnouncementComments announcementId="a1" currentUserId="me" isAdmin={false} />);
    expect(await screen.findByRole("button", { name: "1 comment" })).toBeVisible();
    unmount();
    stored = [];
    render(<AnnouncementComments announcementId="a1" currentUserId="me" isAdmin={false} />);
    expect(await screen.findByRole("button", { name: "0 comments" })).toBeVisible();
  });

  it("shows a toast and stays usable when loading fails", async () => {
    fetchMock.mockReset();
    fetchMock.mockRejectedValue(new Error("offline"));
    setup();
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Failed to load comments"));
  });
});

describe("AnnouncementComments: reading and posting", () => {
  it("opens a dialog listing who said what", async () => {
    const user = setup();
    const dialog = await open(user);
    expect(within(dialog).getByText("Rina")).toBeVisible();
    expect(within(dialog).getByText("Great news")).toBeVisible();
    expect(within(dialog).getByText("Bob")).toBeVisible();
    expect(within(dialog).getByText("Thanks for sharing")).toBeVisible();
  });

  it("says so when there are none", async () => {
    stored = [];
    const user = setup();
    const dialog = await open(user);
    expect(within(dialog).getByText(/no comments yet/i)).toBeVisible();
  });

  it("posts a comment, adds it to the list and clears the box", async () => {
    const user = setup();
    const dialog = await open(user);
    const box = within(dialog).getByPlaceholderText(/write a comment/i);
    expect(within(dialog).getByRole("button", { name: "Post" })).toBeDisabled();
    await user.type(box, "  Looks good  ");
    await user.click(within(dialog).getByRole("button", { name: "Post" }));

    const post = fetchMock.mock.calls.find(([, init]) => init?.method === "POST")!;
    expect(JSON.parse(post[1].body)).toEqual({ body: "Looks good" });
    expect(await within(dialog).findByText("Looks good")).toBeVisible();
    expect(box).toHaveValue("");
  });
});

describe("AnnouncementComments: deleting", () => {
  it("lets you delete your own comment, and nobody else's", async () => {
    const user = setup();
    const dialog = await open(user);
    expect(within(dialog).getAllByRole("button", { name: /delete comment/i })).toHaveLength(1);
  });

  it("lets an admin delete any comment", async () => {
    const user = setup({ isAdmin: true });
    const dialog = await open(user);
    expect(within(dialog).getAllByRole("button", { name: /delete comment/i })).toHaveLength(2);
  });

  it("removes a deleted comment from the list", async () => {
    const user = setup();
    const dialog = await open(user);
    await user.click(within(dialog).getByRole("button", { name: /delete comment/i }));
    await waitFor(() => expect(within(dialog).queryByText("Great news")).not.toBeInTheDocument());
    expect(fetchMock).toHaveBeenCalledWith("/api/announcements/a1/comments/c1", { method: "DELETE" });
    expect(within(dialog).getByText("Thanks for sharing")).toBeVisible();
  });
});

describe("AnnouncementComments: accessibility", () => {
  it("labels the count with words and an icon, not an emoji", async () => {
    setup();
    const trigger = await screen.findByRole("button", { name: "2 comments" });
    expect(trigger.textContent).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(trigger.querySelector("svg")).not.toBeNull();
  });

  it("makes the count a comfortable tap target", async () => {
    setup();
    expect((await screen.findByRole("button", { name: "2 comments" })).className).toContain("min-h-11");
  });

  it("draws the delete control as an icon button with a real hit area, not a bare '✕'", async () => {
    const user = setup();
    const dialog = await open(user);
    const del = within(dialog).getByRole("button", { name: /delete comment/i });
    expect(del.textContent).not.toContain("✕");
    expect(del.querySelector("svg")).not.toBeNull();
    expect(del.className).toMatch(/size-(8|9|10|11)|min-h-(8|9|10|11)/);
  });
});
