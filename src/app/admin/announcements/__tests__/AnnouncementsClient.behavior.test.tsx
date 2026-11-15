// @vitest-environment jsdom
import { describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }) }));
vi.mock("@/components/theme/ThemeToggle", () => ({ ThemeToggle: () => null }));

import AnnouncementsClient from "../AnnouncementsClient";
import type { Announcement } from "@/lib/db/schema";

const item = (id: string, status: "draft" | "published"): Announcement =>
  ({
    id,
    title: `Title ${id}`,
    body: "Body",
    status,
    imageData: null,
    imageAlt: null,
    imageDisplayMode: "contain",
    publishedAt: status === "published" ? new Date("2026-10-20T12:00:00Z") : null,
    expiresAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  }) as Announcement;

describe("AnnouncementsClient layout", () => {
  it("has the shared admin navigation, with announcements as the current section", () => {
    render(<AnnouncementsClient initialAnnouncements={[]} />);
    const nav = screen.getByRole("navigation", { name: /admin sections/i });
    expect(within(nav).getByRole("link", { name: "Announcements" })).toHaveAttribute("aria-current", "page");
  });

  it("counts the announcements, and how many are live", () => {
    render(<AnnouncementsClient initialAnnouncements={[item("1", "published"), item("2", "draft"), item("3", "published")]} />);
    expect(screen.getByText(/total/i)).toHaveTextContent("3 total · 2 published");
  });

  it("offers one clear way to write a new announcement", () => {
    render(<AnnouncementsClient initialAnnouncements={[item("1", "draft")]} />);
    expect(screen.getByRole("link", { name: /new announcement/i })).toHaveAttribute("href", "/admin/announcements/new");
  });

  it("uses no faded text", () => {
    const { container } = render(<AnnouncementsClient initialAnnouncements={[]} />);
    expect(container.innerHTML).not.toMatch(/text-muted-foreground\/\d+/);
  });
});
