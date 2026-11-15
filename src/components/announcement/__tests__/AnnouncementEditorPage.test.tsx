// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";

const push = vi.fn();
const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, refresh }) }));
vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }) }));
vi.mock("@/components/theme/ThemeToggle", () => ({ ThemeToggle: () => null }));

// The real form is covered in AnnouncementForm.test.tsx; here it only hands over values.
const VALUES = {
  title: "Office closed",
  body: "See you Monday",
  imageData: "",
  imageAlt: "",
  imageDisplayMode: "contain" as const,
  expiresAt: "",
  status: "draft" as "draft" | "published",
};
let nextValues = VALUES;
vi.mock("../AnnouncementForm", () => ({
  default: ({ onSubmit, onChange, submitLabel }: { onSubmit: (v: typeof VALUES) => void; onChange: (v: typeof VALUES) => void; submitLabel: string }) => (
    <div>
      <button onClick={() => onSubmit(nextValues)}>{submitLabel}</button>
      <button onClick={() => onChange({ ...VALUES, title: "Live title", body: "Live body" })}>edit-preview</button>
    </div>
  ),
}));

import { toast } from "sonner";
import AnnouncementEditorPage from "../AnnouncementEditorPage";
import type { Announcement } from "@/lib/db/schema";

const EXISTING = {
  id: "a1",
  title: "Existing title",
  body: "Existing body",
  status: "draft",
  imageData: null,
  imageAlt: null,
  imageDisplayMode: "contain",
  publishedAt: null,
  expiresAt: null,
  createdAt: new Date(),
  updatedAt: new Date(),
} as Announcement;

const fetchMock = vi.fn();
const reply = (body: Record<string, unknown>) => fetchMock.mockResolvedValueOnce({ json: async () => body });

beforeEach(() => {
  fetchMock.mockReset();
  push.mockReset();
  refresh.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  vi.mocked(toast.success).mockClear();
  vi.mocked(toast.error).mockClear();
  nextValues = VALUES;
});

describe("AnnouncementEditorPage: creating", () => {
  it("names the page and offers Create", () => {
    render(<AnnouncementEditorPage mode="create" />);
    expect(screen.getByRole("heading", { name: "New Announcement" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Create" })).toBeVisible();
  });

  it("creates a draft with one request, then goes back to the list", async () => {
    reply({ success: true, data: { id: "new1" } });
    const user = userEvent.setup();
    render(<AnnouncementEditorPage mode="create" />);
    await user.click(screen.getByRole("button", { name: "Create" }));

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/admin/announcements");
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body)).toEqual({
      title: "Office closed",
      body: "See you Monday",
      imageDisplayMode: "contain",
      expiresAt: null,
    });
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Announcement created"));
    expect(push).toHaveBeenCalledWith("/admin/announcements");
    expect(refresh).toHaveBeenCalled();
  });

  it("publishes with a second request when it was created as published", async () => {
    nextValues = { ...VALUES, status: "published" };
    reply({ success: true, data: { id: "new1" } });
    reply({ success: true });
    const user = userEvent.setup();
    render(<AnnouncementEditorPage mode="create" />);
    await user.click(screen.getByRole("button", { name: "Create" }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    const [url, init] = fetchMock.mock.calls[1];
    expect(url).toBe("/api/admin/announcements/new1");
    expect(init.method).toBe("PATCH");
    expect(JSON.parse(init.body)).toEqual({ status: "published" });
  });

  it("sends an expiry as an ISO time", async () => {
    nextValues = { ...VALUES, expiresAt: "2026-12-01T09:00" };
    reply({ success: true, data: { id: "new1" } });
    const user = userEvent.setup();
    render(<AnnouncementEditorPage mode="create" />);
    await user.click(screen.getByRole("button", { name: "Create" }));
    const sent = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(sent.expiresAt).toBe(new Date("2026-12-01T09:00").toISOString());
  });

  it("stays on the page and says why when the server refuses", async () => {
    reply({ success: false, error: "Title too long" });
    const user = userEvent.setup();
    render(<AnnouncementEditorPage mode="create" />);
    await user.click(screen.getByRole("button", { name: "Create" }));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Title too long"));
    expect(push).not.toHaveBeenCalled();
  });
});

describe("AnnouncementEditorPage: editing", () => {
  it("names the announcement being edited and offers Save changes", () => {
    render(<AnnouncementEditorPage mode="edit" announcement={EXISTING} />);
    expect(screen.getByRole("heading", { name: "Edit Announcement" })).toBeVisible();
    expect(screen.getByText("Existing title", { selector: "p" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Save changes" })).toBeVisible();
  });

  it("updates in one request, sending null for a removed image and expiry", async () => {
    reply({ success: true, data: {} });
    const user = userEvent.setup();
    render(<AnnouncementEditorPage mode="edit" announcement={EXISTING} />);
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/admin/announcements/a1");
    expect(init.method).toBe("PATCH");
    expect(JSON.parse(init.body)).toEqual({
      title: "Office closed",
      body: "See you Monday",
      imageData: null,
      imageAlt: null,
      imageDisplayMode: "contain",
      expiresAt: null,
      status: "draft",
    });
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Announcement updated"));
    expect(push).toHaveBeenCalledWith("/admin/announcements");
  });
});

describe("AnnouncementEditorPage: the live preview", () => {
  it("is labelled, and follows what is typed", async () => {
    const user = userEvent.setup();
    render(<AnnouncementEditorPage mode="create" />);
    expect(screen.getByText(/live preview/i)).toBeVisible();
    await user.click(screen.getByRole("button", { name: "edit-preview" }));
    expect(screen.getByRole("heading", { name: "Live title" })).toBeVisible();
  });

  it("explains where the announcement will appear", () => {
    render(<AnnouncementEditorPage mode="create" />);
    expect(screen.getByText(/how it will appear/i)).toBeVisible();
  });

  it("uses no faded text", () => {
    const { container } = render(<AnnouncementEditorPage mode="create" />);
    expect(container.innerHTML).not.toMatch(/text-muted-foreground\/\d+/);
  });
});
