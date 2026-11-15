// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

import FlagBadges from "../FlagBadges";

describe("FlagBadges", () => {
  it("spells out escalations and incidents with their counts", () => {
    render(<FlagBadges escalationCount={2} incidentCount={3} />);
    expect(screen.getByText("2 escalations")).toBeVisible();
    expect(screen.getByText("3 incidents")).toBeVisible();
  });

  it("uses the singular for exactly one", () => {
    render(<FlagBadges escalationCount={1} incidentCount={1} />);
    expect(screen.getByText("1 escalation")).toBeVisible();
    expect(screen.getByText("1 incident")).toBeVisible();
  });

  it("shows only what there is", () => {
    render(<FlagBadges escalationCount={0} incidentCount={2} />);
    expect(screen.queryByText(/escalation/)).not.toBeInTheDocument();
    expect(screen.getByText("2 incidents")).toBeVisible();
  });

  it("renders nothing when nothing is flagged", () => {
    const { container } = render(<FlagBadges escalationCount={0} incidentCount={0} />);
    expect(container).toBeEmptyDOMElement();
  });
});
