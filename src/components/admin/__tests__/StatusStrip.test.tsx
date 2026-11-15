// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import { render, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

import StatusStrip from "../StatusStrip";

const COUNTS = { "on-track": 5, "at-risk": 1, "off-track": 1 };

describe("StatusStrip", () => {
  it("reads as one sentence: how many of the team submitted, and the rate", () => {
    render(<StatusStrip submitted={7} total={9} counts={COUNTS} />);
    const region = screen.getByRole("region", { name: /week at a glance/i });
    expect(region).toHaveTextContent("7 of 9 submitted");
    expect(region).toHaveTextContent("78%");
  });

  it("shows the count for each health state, labelled in words", () => {
    render(<StatusStrip submitted={7} total={9} counts={COUNTS} />);
    const list = screen.getByRole("list", { name: /health/i });
    const items = within(list).getAllByRole("listitem");
    expect(items).toHaveLength(3);
    expect(items[0]).toHaveTextContent("5");
    expect(items[0]).toHaveTextContent("On track");
    expect(items[1]).toHaveTextContent("1");
    expect(items[1]).toHaveTextContent("At risk");
    expect(items[2]).toHaveTextContent("Off track");
  });

  it("still shows a state that has nobody in it", () => {
    render(<StatusStrip submitted={2} total={2} counts={{ "on-track": 2, "at-risk": 0, "off-track": 0 }} />);
    expect(screen.getByText("Off track")).toBeVisible();
  });

  it("copes with an empty team", () => {
    render(<StatusStrip submitted={0} total={0} counts={{ "on-track": 0, "at-risk": 0, "off-track": 0 }} />);
    expect(screen.getByRole("region", { name: /week at a glance/i })).toHaveTextContent("0 of 0 submitted");
  });

  it("uses no faded text", () => {
    const { container } = render(<StatusStrip submitted={7} total={9} counts={COUNTS} />);
    expect(container.innerHTML).not.toMatch(/text-muted-foreground\/\d+/);
  });
});
