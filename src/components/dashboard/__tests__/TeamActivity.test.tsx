// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

import TeamActivity from "../TeamActivity";

const GROUPS = [
  {
    monthLabel: "October 2026",
    items: [
      { weekId: "W43-10-2026", count: 3 },
      { weekId: "W42-10-2026", count: 1 },
    ],
  },
  { monthLabel: "September 2026", items: [{ weekId: "W39-09-2026", count: 2 }] },
  { monthLabel: "August 2026", items: [{ weekId: "W35-08-2026", count: 4 }] },
];

describe("TeamActivity", () => {
  it("renders nothing when there is no team activity", () => {
    const { container } = render(<TeamActivity groups={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("groups weeks under their month", () => {
    render(<TeamActivity groups={GROUPS} />);
    expect(screen.getByRole("heading", { name: /team activity/i })).toBeVisible();
    expect(screen.getByText("October 2026")).toBeVisible();
    expect(screen.getByText("September 2026")).toBeVisible();
  });

  it("links each week to its team page and counts its reports", () => {
    render(<TeamActivity groups={GROUPS} />);
    const link = screen.getByRole("link", { name: /W43-10-2026/ });
    expect(link).toHaveAttribute("href", "/team/W43-10-2026");
    expect(link).toHaveTextContent("3 reports");
    expect(screen.getByRole("link", { name: /W42-10-2026/ })).toHaveTextContent("1 report");
    expect(screen.getByRole("link", { name: /W42-10-2026/ })).not.toHaveTextContent("1 reports");
  });

  it("shows only the two most recent months", () => {
    render(<TeamActivity groups={GROUPS} />);
    expect(screen.queryByText("August 2026")).not.toBeInTheDocument();
  });

  it("shows only the four most recent weeks of a month", () => {
    const busy = [
      {
        monthLabel: "October 2026",
        items: Array.from({ length: 6 }, (_, i) => ({ weekId: `W${43 - i}-10-2026`, count: 1 })),
      },
    ];
    render(<TeamActivity groups={busy} />);
    expect(screen.getAllByRole("link")).toHaveLength(4);
  });
});
