// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

import CatchUpStrip from "../CatchUpStrip";

describe("CatchUpStrip", () => {
  it("renders nothing when no week was skipped", () => {
    const { container } = render(<CatchUpStrip weekIds={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("says how many weeks are missing", () => {
    render(<CatchUpStrip weekIds={["W41-10-2026", "W40-10-2026"]} />);
    expect(screen.getByRole("region", { name: /catch up/i })).toBeVisible();
    expect(screen.getByText(/2 weeks without a report/i)).toBeVisible();
  });

  it("uses the singular for one week", () => {
    render(<CatchUpStrip weekIds={["W41-10-2026"]} />);
    expect(screen.getByText(/1 week without a report/i)).toBeVisible();
  });

  it("links each missing week to its report form", () => {
    render(<CatchUpStrip weekIds={["W41-10-2026", "W40-10-2026"]} />);
    expect(screen.getByRole("link", { name: "Backfill W41-10-2026" })).toHaveAttribute("href", "/report/W41-10-2026");
    expect(screen.getByRole("link", { name: "Backfill W40-10-2026" })).toHaveAttribute("href", "/report/W40-10-2026");
  });
});
