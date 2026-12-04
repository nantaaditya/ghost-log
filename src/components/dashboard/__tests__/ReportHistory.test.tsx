// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import { render, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

import ReportHistory, { type HistoryReport } from "../ReportHistory";

const submitted = (weekId: string, id = weekId): HistoryReport => ({
  id,
  weekId,
  status: "submitted",
  submittedAt: new Date("2026-10-20T12:00:00Z"),
});

const draft = (weekId: string): HistoryReport => ({ id: weekId, weekId, status: "draft", submittedAt: null });

describe("ReportHistory", () => {
  it("renders nothing when there are no past reports", () => {
    const { container } = render(<ReportHistory reports={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("lists each report with its week id and a status in words", () => {
    render(<ReportHistory reports={[submitted("W42-10-2026"), draft("W41-10-2026")]} />);
    const rows = screen.getAllByRole("listitem");
    expect(rows).toHaveLength(2);
    expect(within(rows[0]).getByText("W42-10-2026")).toHaveClass("font-mono");
    expect(within(rows[0]).getByText(/submitted/i)).toBeVisible();
    expect(within(rows[1]).getByText(/draft/i)).toBeVisible();
  });

  it("gives a submitted report View and Edit links that name the week", () => {
    render(<ReportHistory reports={[submitted("W42-10-2026")]} />);
    expect(screen.getByRole("link", { name: "View report W42-10-2026" })).toHaveAttribute(
      "href",
      "/report/W42-10-2026/view",
    );
    expect(screen.getByRole("link", { name: "Edit report W42-10-2026" })).toHaveAttribute("href", "/report/W42-10-2026");
  });

  it("gives a draft a Continue link", () => {
    render(<ReportHistory reports={[draft("W41-10-2026")]} />);
    expect(screen.getByRole("link", { name: "Continue report W41-10-2026" })).toHaveAttribute(
      "href",
      "/report/W41-10-2026",
    );
  });

  it("never hides actions behind hover, which a phone cannot do", () => {
    const { container } = render(<ReportHistory reports={[submitted("W42-10-2026"), draft("W41-10-2026")]} />);
    expect(container.innerHTML).not.toContain("opacity-0");
    expect(container.innerHTML).not.toContain("group-hover:opacity");
  });

  it("shows only the most recent few and says how many there are", () => {
    const many = Array.from({ length: 12 }, (_, i) => submitted(`W${30 - i}-07-2026`));
    render(<ReportHistory reports={many} limit={8} />);
    expect(screen.getAllByRole("listitem")).toHaveLength(8);
    expect(screen.getByText("12")).toBeVisible();
  });
});

describe("ReportHistory on a phone", () => {
  it("gives every row action a thumb-sized target", () => {
    render(<ReportHistory reports={[{ id: "r1", weekId: "W1-10-2026", status: "submitted", submittedAt: null }]} />);
    for (const link of screen.getAllByRole("link")) expect(link.className).toContain("h-11");
  });
});
