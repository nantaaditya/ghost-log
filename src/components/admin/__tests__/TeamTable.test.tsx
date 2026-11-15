// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import { render, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

import TeamTable from "../TeamTable";
import type { RecapRow } from "@/lib/report/recap";

const ROWS: RecapRow[] = [
  { userId: "u2", userName: "Bob", health: "off-track", escalationCount: 2, incidentCount: 1, priority: "Fix settlement" },
  { userId: "u1", userName: "Amy", health: "on-track", escalationCount: 0, incidentCount: 0, priority: "" },
];

describe("TeamTable", () => {
  it("lists members in the order it is given, one row each", () => {
    render(<TeamTable weekId="W43-10-2026" members={ROWS} />);
    const rows = within(screen.getByRole("list", { name: /team status/i })).getAllByRole("listitem");
    expect(rows).toHaveLength(2);
    expect(rows[0]).toHaveTextContent("Bob");
    expect(rows[1]).toHaveTextContent("Amy");
  });

  it("makes each whole row a link to that member's report for the week", () => {
    render(<TeamTable weekId="W43-10-2026" members={ROWS} />);
    expect(screen.getByRole("link", { name: /Bob/ })).toHaveAttribute("href", "/admin/reports/u2/W43-10-2026");
    expect(screen.getByRole("link", { name: /Amy/ })).toHaveAttribute("href", "/admin/reports/u1/W43-10-2026");
  });

  it("shows health in words, not just colour", () => {
    render(<TeamTable weekId="W43-10-2026" members={ROWS} />);
    expect(screen.getByText("Off track")).toBeVisible();
    expect(screen.getByText("On track")).toBeVisible();
  });

  it("spells out escalations and incidents instead of abbreviating them", () => {
    render(<TeamTable weekId="W43-10-2026" members={ROWS} />);
    expect(screen.getByText("2 escalations")).toBeVisible();
    expect(screen.getByText("1 incident")).toBeVisible();
    expect(screen.queryByText(/\besc\b/i)).not.toBeInTheDocument();
  });

  it("uses the singular for exactly one", () => {
    render(
      <TeamTable
        weekId="W43-10-2026"
        members={[{ userId: "u1", userName: "Amy", health: "at-risk", escalationCount: 1, incidentCount: 2, priority: "" }]}
      />,
    );
    expect(screen.getByText("1 escalation")).toBeVisible();
    expect(screen.getByText("2 incidents")).toBeVisible();
  });

  it("shows the member's first priority, or a dash when there is none", () => {
    render(<TeamTable weekId="W43-10-2026" members={ROWS} />);
    expect(screen.getByText("Fix settlement")).toBeInTheDocument();
    expect(within(screen.getByRole("link", { name: /Amy/ })).getByText("—")).toBeInTheDocument();
  });

  it("gives a member with nothing flagged no empty row of its own on a phone", () => {
    render(<TeamTable weekId="W4-10-2026" members={ROWS} />);
    const unflagged = screen.getByRole("link", { name: /Amy/ }).querySelector("[data-flags]");
    const flagged = screen.getByRole("link", { name: /Bob/ }).querySelector("[data-flags]");
    expect(unflagged).toHaveClass("hidden", "md:flex");
    expect(flagged).not.toHaveClass("hidden");
  });

  it("renders nothing for an empty list", () => {
    const { container } = render(<TeamTable weekId="W43-10-2026" members={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});
