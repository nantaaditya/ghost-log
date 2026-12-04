// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";

vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }) }));
vi.mock("../AnnouncementComments", () => ({
  default: ({ announcementId }: { announcementId: string }) => <div data-testid="comments">{announcementId}</div>,
}));

import { toast } from "sonner";
import { AnnouncementsProvider, EarlierAnnouncements, NewAnnouncements } from "../Announcements";
import type { Announcement } from "@/lib/db/schema";

const make = (n: number): Announcement =>
  ({
    id: `a${n}`,
    title: `Title ${n}`,
    body: `**Body** ${n}`,
    status: "published",
    imageData: null,
    imageAlt: null,
    imageDisplayMode: "contain",
    publishedAt: new Date("2026-10-20T12:00:00Z"),
    expiresAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  }) as Announcement;

function setup(count: number, acknowledged: string[] = [], extra: Partial<Announcement> = {}) {
  const user = userEvent.setup();
  const view = render(
    <AnnouncementsProvider
      announcements={Array.from({ length: count }, (_, i) => ({ ...make(i + 1), ...extra }))}
      acknowledged={acknowledged}
      currentUserId="u1"
      isAdmin={false}
    >
      <NewAnnouncements />
      <EarlierAnnouncements />
    </AnnouncementsProvider>,
  );
  return { user, ...view };
}

const fresh = () => screen.getByRole("region", { name: "New announcements" });
const earlier = () => screen.getByRole("region", { name: "Earlier announcements" });
const titles = (region: HTMLElement) => within(region).getAllByRole("heading").map((h) => h.textContent).filter((t) => t?.startsWith("Title"));

beforeEach(() => {
  document.cookie = "ack-announcements=; Max-Age=0; Path=/";
  vi.mocked(toast).mockClear();
});

describe("new announcements", () => {
  it("renders nothing at all when there are none", () => {
    const { container } = setup(0);
    expect(container).toBeEmptyDOMElement();
  });

  it("puts the newest three up front, counted, and the rest below", () => {
    setup(4);
    expect(within(fresh()).getByRole("heading", { name: "New for you · 3" })).toBeInTheDocument();
    expect(titles(fresh())).toEqual(["Title 1", "Title 2", "Title 3"]);
    expect(titles(earlier())).toEqual(["Title 4"]);
  });

  it("shows a new one in full: poster, formatted body and comments, without opening anything", () => {
    setup(1, [], { imageData: "data:image/png;base64,AAAA", imageAlt: "Poster" });
    expect(within(fresh()).getByRole("img", { name: "Poster" })).toBeInTheDocument();
    expect(within(fresh()).getByText("Body", { selector: "strong" })).toBeInTheDocument();
    expect(within(fresh()).getByTestId("comments")).toHaveTextContent("a1");
  });

  it("puts several in one swipeable carousel", () => {
    setup(2);
    expect(within(fresh()).getByTestId("announcement-track")).toHaveClass("snap-x");
  });

  it("leaves out announcements already acknowledged in this browser", () => {
    setup(2, ["a1"]);
    expect(titles(fresh())).toEqual(["Title 2"]);
    expect(titles(earlier())).toEqual(["Title 1"]);
  });
});

describe("Got it", () => {
  it("moves one down, remembers it in a cookie, and can be undone", async () => {
    const { user } = setup(2);
    await user.click(screen.getByRole("button", { name: "Got it: Title 1" }));
    expect(titles(fresh())).toEqual(["Title 2"]);
    expect(titles(earlier())).toEqual(["Title 1"]);
    expect(document.cookie).toContain("ack-announcements=a1");

    const [, options] = vi.mocked(toast).mock.calls[0] as unknown as [string, { action: { label: string; onClick: () => void } }];
    expect(options.action.label).toBe("Undo");
    act(() => options.action.onClick());
    expect(titles(fresh())).toEqual(["Title 1", "Title 2"]);
    expect(document.cookie).not.toContain("a1");
  });

  it("takes the whole band away after the last one", async () => {
    const { user } = setup(1);
    await user.click(screen.getByRole("button", { name: "Got it: Title 1" }));
    expect(screen.queryByRole("region", { name: "New announcements" })).not.toBeInTheDocument();
  });
});

describe("reading", () => {
  it("opens the whole announcement with its comments", async () => {
    const { user } = setup(1, ["a1"]);
    await user.click(screen.getByRole("button", { name: "Read: Title 1" }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("Body", { selector: "strong" })).toBeInTheDocument();
    expect(within(dialog).getByTestId("comments")).toHaveTextContent("a1");
  });

  it("does not let the dialog squash a tall card", async () => {
    const { user } = setup(1, ["a1"]);
    await user.click(screen.getByRole("button", { name: "Read: Title 1" }));
    // As a grid item an overflow-hidden card may shrink to the dialog's height and cut itself off.
    expect(await screen.findByRole("dialog")).toHaveClass("block");
  });

  it("shows a few earlier ones, with the rest a tap away", async () => {
    const all = Array.from({ length: 7 }, (_, i) => `a${i + 1}`);
    const { user } = setup(7, all);
    expect(titles(earlier())).toHaveLength(4);
    await user.click(within(earlier()).getByRole("button", { name: "Show all 7" }));
    expect(titles(earlier())).toHaveLength(7);
  });
});
