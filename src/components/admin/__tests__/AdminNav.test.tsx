// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import { render, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

import AdminNav from "../AdminNav";

describe("AdminNav", () => {
  it("is one navigation landmark with a link to every admin section", () => {
    render(<AdminNav current="overview" />);
    const nav = screen.getByRole("navigation", { name: /admin sections/i });
    expect(within(nav).getByRole("link", { name: "Overview" })).toHaveAttribute("href", "/admin");
    expect(within(nav).getByRole("link", { name: "Recap" })).toHaveAttribute("href", "/admin/recap");
    expect(within(nav).getByRole("link", { name: "Announcements" })).toHaveAttribute("href", "/admin/announcements");
    expect(within(nav).getByRole("link", { name: "Settings" })).toHaveAttribute("href", "/admin/settings");
  });

  it("marks the current section, and only that one", () => {
    render(<AdminNav current="recap" />);
    expect(screen.getByRole("link", { name: "Recap" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Overview" })).not.toHaveAttribute("aria-current");
    expect(screen.getByRole("link", { name: "Settings" })).not.toHaveAttribute("aria-current");
  });

  it("also leads out to the 1:1s and the member dashboard", () => {
    render(<AdminNav current="overview" />);
    expect(screen.getByRole("link", { name: "1:1s" })).toHaveAttribute("href", "/coach");
    expect(screen.getByRole("link", { name: "Member dashboard" })).toHaveAttribute("href", "/");
  });

  it("never marks an outbound link as the current page", () => {
    render(<AdminNav current="overview" />);
    expect(screen.getByRole("link", { name: "1:1s" })).not.toHaveAttribute("aria-current");
  });

  it("keeps every link a comfortable tap target and nothing faded", () => {
    const { container } = render(<AdminNav current="overview" />);
    expect(container.innerHTML).toContain("min-h-11");
    expect(container.innerHTML).not.toMatch(/text-muted-foreground\/\d+/);
  });
});
