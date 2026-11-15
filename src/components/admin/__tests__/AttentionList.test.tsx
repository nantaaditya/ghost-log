// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

import AttentionList from "../AttentionList";

const NONE = { offTrack: [], notSubmitted: [], unreadable: [], escalations: [] };

describe("AttentionList", () => {
  it("says plainly when nothing needs attention", () => {
    render(<AttentionList weekId="W43-10-2026" {...NONE} />);
    expect(screen.getByText(/nothing needs attention this week/i)).toBeVisible();
    expect(screen.queryByRole("heading", { name: /needs attention/i })).not.toBeInTheDocument();
  });

  it("names the members reporting off track", () => {
    render(<AttentionList weekId="W43-10-2026" {...NONE} offTrack={["Amy", "Bob"]} />);
    expect(screen.getByRole("heading", { name: /needs attention/i })).toBeVisible();
    expect(screen.getByText(/Amy, Bob/)).toBeVisible();
    expect(screen.getByText(/off track/i)).toBeVisible();
  });

  it("names the members who have not submitted", () => {
    render(<AttentionList weekId="W43-10-2026" {...NONE} notSubmitted={["Cai", "Dee"]} />);
    expect(screen.getByText(/not submitted/i)).toBeVisible();
    expect(screen.getByText(/Cai, Dee/)).toBeVisible();
  });

  it("separates a report that could not be read from one that was never sent", () => {
    render(<AttentionList weekId="W43-10-2026" {...NONE} unreadable={["Eli"]} />);
    expect(screen.getByText(/could not be read/i)).toBeVisible();
    expect(screen.getByText(/Eli/)).toBeVisible();
    expect(screen.queryByText(/not submitted/i)).not.toBeInTheDocument();
  });

  it("lists each escalation as a link to that member's report for the week", () => {
    render(
      <AttentionList
        weekId="W43-10-2026"
        {...NONE}
        escalations={[
          { userId: "u1", userName: "Amy", project: "Cards", topic: "t", ask: "Approve vendor call" },
          { userId: "u2", userName: "Bob", project: "Ledger", topic: "t", ask: "More staff" },
        ]}
      />,
    );
    const link = screen.getByRole("link", { name: /Amy.*Cards.*Approve vendor call/ });
    expect(link).toHaveAttribute("href", "/admin/reports/u1/W43-10-2026");
    expect(screen.getByRole("link", { name: /Bob.*Ledger/ })).toHaveAttribute("href", "/admin/reports/u2/W43-10-2026");
    expect(screen.getByText(/escalations/i)).toBeVisible();
  });

  it("says the off-track state in words as well as colour", () => {
    const { container } = render(<AttentionList weekId="W43-10-2026" {...NONE} offTrack={["Amy"]} />);
    expect(container.querySelector('[data-health="off-track"]')).not.toBeNull();
  });
});
