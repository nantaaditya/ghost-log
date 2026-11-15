// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import { render, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

import SectionNav from "../SectionNav";

const ITEMS = [
  { id: "health", label: "Health", count: null },
  { id: "escalations", label: "Escalations", count: 2 },
  { id: "delivery", label: "Delivery", count: 0 },
] as const;

describe("SectionNav", () => {
  it("is a navigation landmark with a link to every section", () => {
    render(<SectionNav items={ITEMS} />);
    const nav = screen.getByRole("navigation", { name: /report sections/i });
    const links = within(nav).getAllByRole("link");
    expect(links.map((l) => l.getAttribute("href"))).toEqual([
      "#section-health",
      "#section-escalations",
      "#section-delivery",
    ]);
  });

  it("shows how many items a list section holds, only when it holds some", () => {
    render(<SectionNav items={ITEMS} />);
    expect(screen.getByRole("link", { name: /escalations/i })).toHaveTextContent("2");
    expect(screen.getByRole("link", { name: /delivery/i })).not.toHaveTextContent("0");
    expect(screen.getByRole("link", { name: /health/i })).toHaveTextContent(/^Health$/);
  });

  it("says in words which sections have items, for screen readers", () => {
    render(<SectionNav items={ITEMS} />);
    expect(screen.getByRole("link", { name: /escalations, 2 items/i })).toBeInTheDocument();
  });
});
