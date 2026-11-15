// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

import { HealthPill } from "../health-pill";
import type { HealthIndicator } from "@/types/report";

const CASES: ReadonlyArray<readonly [HealthIndicator, string]> = [
  ["on-track", "On track"],
  ["at-risk", "At risk"],
  ["off-track", "Off track"],
];

describe("HealthPill", () => {
  it.each(CASES)("shows the words '%s' as text, so colour is never the only signal", (state, label) => {
    render(<HealthPill value={state} />);
    expect(screen.getByText(label)).toBeVisible();
  });

  it.each(CASES)("draws a shape icon for %s that screen readers skip", (state) => {
    const { container } = render(<HealthPill value={state} />);
    const icon = container.querySelector("svg");
    expect(icon).not.toBeNull();
    expect(icon).toHaveAttribute("aria-hidden", "true");
  });

  it("uses a different icon for each state", () => {
    const shapes = CASES.map(([state]) => {
      const { container, unmount } = render(<HealthPill value={state} />);
      const html = container.querySelector("svg")!.innerHTML;
      unmount();
      return html;
    });
    expect(new Set(shapes).size).toBe(3);
  });

  it("exposes the state for styling and tests", () => {
    const { container } = render(<HealthPill value="at-risk" />);
    expect(container.firstElementChild).toHaveAttribute("data-health", "at-risk");
  });

  it("uses the amber text token for at risk, not the light amber fill", () => {
    const { container } = render(<HealthPill value="at-risk" />);
    const classes = container.firstElementChild!.className;
    expect(classes).toContain("text-accent-ink");
    expect(classes).not.toMatch(/(^|\s)text-accent(\s|$)/);
  });

  it("accepts extra classes", () => {
    const { container } = render(<HealthPill value="on-track" className="shrink-0" />);
    expect(container.firstElementChild).toHaveClass("shrink-0");
  });
});
