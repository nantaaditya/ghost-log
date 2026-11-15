// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import { render, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

import MemberHistory, { type HistoryEntry } from "../MemberHistory";

const submitted = (weekId: string): HistoryEntry => ({
  id: weekId,
  weekId,
  status: "submitted",
  submittedAt: new Date("2026-10-26T12:00:00Z"),
  updatedAt: new Date("2026-10-26T12:00:00Z"),
});

const draft = (weekId: string): HistoryEntry => ({
  id: weekId,
  weekId,
  status: "draft",
  submittedAt: null,
  updatedAt: new Date("2026-10-20T12:00:00Z"),
});

describe("MemberHistory", () => {
  it("says so when the member has no reports", () => {
    render(<MemberHistory userId="u1" reports={[]} />);
    expect(screen.getByText(/no reports yet/i)).toBeVisible();
  });

  it("lists reports in the order given, week ids in the mono face", () => {
    render(<MemberHistory userId="u1" reports={[submitted("W4-10-2026"), draft("W3-10-2026")]} />);
    const rows = screen.getAllByRole("listitem");
    expect(rows).toHaveLength(2);
    expect(within(rows[0]).getByText("W4-10-2026")).toHaveClass("font-mono");
    expect(within(rows[1]).getByText("W3-10-2026")).toBeVisible();
  });

  it("says in words whether each report was submitted or is still a draft, with a date", () => {
    render(<MemberHistory userId="u1" reports={[submitted("W4-10-2026"), draft("W3-10-2026")]} />);
    expect(screen.getByText(/submitted .*oct 26, 2026/i)).toBeVisible();
    expect(screen.getByText(/draft .*oct 20, 2026/i)).toBeVisible();
  });

  it("links a submitted report to its page, always visible", () => {
    const { container } = render(<MemberHistory userId="u1" reports={[submitted("W4-10-2026")]} />);
    expect(screen.getByRole("link", { name: "View report W4-10-2026" })).toHaveAttribute(
      "href",
      "/admin/reports/u1/W4-10-2026",
    );
    expect(container.innerHTML).not.toContain("opacity-0");
  });

  it("does not offer to open a draft", () => {
    render(<MemberHistory userId="u1" reports={[draft("W3-10-2026")]} />);
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("counts the reports", () => {
    render(<MemberHistory userId="u1" reports={[submitted("W4-10-2026"), draft("W3-10-2026")]} />);
    expect(screen.getByText("2")).toBeVisible();
  });
});
