// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

import { WeekCode } from "../week-code";

describe("WeekCode", () => {
  it("shows the week id as written", () => {
    render(<WeekCode weekId="W43-10-2026" />);
    expect(screen.getByText("W43-10-2026")).toBeVisible();
  });

  it("is set in the mono face with aligned digits, so ids line up in a list", () => {
    render(<WeekCode weekId="W43-10-2026" />);
    const node = screen.getByText("W43-10-2026");
    expect(node).toHaveClass("font-mono");
    expect(node).toHaveClass("tabular-nums");
  });

  it("accepts extra classes", () => {
    render(<WeekCode weekId="W1-01-2026" className="text-xs" />);
    expect(screen.getByText("W1-01-2026")).toHaveClass("text-xs");
  });
});
