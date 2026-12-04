// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

import ThisWeekPanel from "../ThisWeekPanel";

const WEEK = "W43-10-2026";

describe("ThisWeekPanel", () => {
  it("names the week in the mono face so it reads as an identifier", () => {
    render(<ThisWeekPanel weekId={WEEK} state="not-started" />);
    expect(screen.getByText(WEEK)).toHaveClass("font-mono");
  });

  describe("not started", () => {
    it("says so in words and offers one clear way to begin", () => {
      render(<ThisWeekPanel weekId={WEEK} state="not-started" />);
      expect(screen.getByRole("heading", { name: /not started/i })).toBeVisible();
      expect(screen.getByRole("link", { name: "Write report" })).toHaveAttribute("href", "/report/new");
      expect(screen.queryByRole("link", { name: /preview/i })).not.toBeInTheDocument();
    });
  });

  describe("draft", () => {
    it("says a draft is in progress and offers to continue or preview it", () => {
      render(<ThisWeekPanel weekId={WEEK} state="draft" />);
      expect(screen.getByRole("heading", { name: /draft in progress/i })).toBeVisible();
      expect(screen.getByRole("link", { name: "Continue editing" })).toHaveAttribute("href", `/report/${WEEK}`);
      expect(screen.getByRole("link", { name: "Preview" })).toHaveAttribute("href", `/report/${WEEK}/view`);
    });
  });

  describe("submitted", () => {
    it("says it was submitted, with the day, and offers to view or edit", () => {
      render(<ThisWeekPanel weekId={WEEK} state="submitted" submittedAt={new Date("2026-10-27T12:00:00Z")} />);
      expect(screen.getByRole("heading", { name: /submitted/i })).toBeVisible();
      expect(screen.getByText(/oct 27/i)).toBeVisible();
      expect(screen.getByRole("link", { name: "View report" })).toHaveAttribute("href", `/report/${WEEK}/view`);
      expect(screen.getByRole("link", { name: "Edit report" })).toHaveAttribute("href", `/report/${WEEK}`);
    });

    it("still renders when the submit time is missing", () => {
      render(<ThisWeekPanel weekId={WEEK} state="submitted" submittedAt={null} />);
      expect(screen.getByRole("heading", { name: /submitted/i })).toBeVisible();
    });
  });

  it("never hides an action behind hover, which a phone cannot do", () => {
    for (const state of ["not-started", "draft", "submitted"] as const) {
      const { container, unmount } = render(<ThisWeekPanel weekId={WEEK} state={state} />);
      expect(container.innerHTML).not.toContain("opacity-0");
      expect(container.innerHTML).not.toContain("group-hover:opacity");
      unmount();
    }
  });

  it("is one labelled region", () => {
    render(<ThisWeekPanel weekId={WEEK} state="draft" />);
    expect(screen.getByRole("region", { name: /this week/i })).toBeVisible();
  });
});

describe("ThisWeekPanel on a phone", () => {
  it("makes the main action tall", () => {
    render(<ThisWeekPanel weekId={WEEK} state="not-started" />);
    expect(screen.getByRole("link", { name: "Write report" }).className).toContain("h-12");
  });
});
