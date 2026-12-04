// @vitest-environment jsdom
import { describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

vi.mock("@/components/theme/ThemeToggle", () => ({ ThemeToggle: () => null }));
vi.mock("next-auth/react", () => ({ signOut: vi.fn() }));
vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }) }));

import { AppTabBar, AppTopBar } from "../AppNav";

const base = { isAdmin: false, unreadMessages: 0, current: "home" as const };

describe.each([
  ["top bar", () => render(<AppTopBar userName="Rina Putri" {...base} />)],
  ["tab bar", () => render(<AppTabBar {...base} />)],
])("the %s", (_, mount) => {
  it("links to Home, Report and 1:1, marking where you are", () => {
    mount();
    const nav = screen.getByRole("navigation");
    expect(within(nav).getByRole("link", { name: "Home" })).toHaveAttribute("aria-current", "page");
    expect(within(nav).getByRole("link", { name: "Report" })).toHaveAttribute("href", "/report/new");
    expect(within(nav).getByRole("link", { name: "1:1" })).toHaveAttribute("href", "/coach");
    expect(within(nav).queryByRole("link", { name: "Admin" })).not.toBeInTheDocument();
  });
});

describe("navigation details", () => {
  it("adds Admin for an admin and says how many messages are unread", () => {
    render(<AppTabBar {...base} isAdmin unreadMessages={2} />);
    expect(screen.getByRole("link", { name: "Admin" })).toHaveAttribute("href", "/admin");
    expect(screen.getByRole("link", { name: "1:1, 2 unread" })).toHaveTextContent("2");
  });

  it("keeps the tab bar for phones, clear of the home indicator, with tall targets", () => {
    render(<AppTabBar {...base} />);
    const nav = screen.getByRole("navigation");
    expect(nav).toHaveClass("md:hidden", "fixed");
    expect(nav.className).toContain("safe-area-inset-bottom");
    for (const link of within(nav).getAllByRole("link")) expect(link.className).toContain("min-h-14");
  });

  it("names the signed-in person and offers sign out", () => {
    render(<AppTopBar userName="Rina Putri" {...base} />);
    expect(screen.getByText("Rina Putri")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /sign out/i })).toBeInTheDocument();
  });
});
