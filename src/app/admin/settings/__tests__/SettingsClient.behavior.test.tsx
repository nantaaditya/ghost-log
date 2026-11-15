// @vitest-environment jsdom
import { describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";

vi.mock("next-auth/react", () => ({ signOut: vi.fn() }));
vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }) }));

import SettingsClient from "../SettingsClient";

/** The redesigned settings screen. The save/update behaviour itself is pinned in SettingsClient.test.tsx. */

function setup() {
  const user = userEvent.setup();
  render(<SettingsClient name="Nanta" email="nanta@example.com" />);
  return user;
}

describe("SettingsClient layout", () => {
  it("has the shared admin navigation, with settings as the current section", () => {
    setup();
    const nav = screen.getByRole("navigation", { name: /admin sections/i });
    expect(within(nav).getByRole("link", { name: "Settings" })).toHaveAttribute("aria-current", "page");
  });

  it("splits the two forms into named sections", () => {
    setup();
    const profile = screen.getByRole("region", { name: /^profile$/i });
    const password = screen.getByRole("region", { name: /change password/i });
    expect(within(profile).getByRole("button", { name: /save profile/i })).toBeVisible();
    expect(within(password).getByRole("button", { name: /update password/i })).toBeVisible();
  });
});

describe("SettingsClient fields", () => {
  it("tells the browser and password managers what each field is", () => {
    setup();
    const profile = screen.getByRole("region", { name: /^profile$/i });
    const password = screen.getByRole("region", { name: /change password/i });
    expect(within(profile).getByLabelText(/display name/i)).toHaveAttribute("autocomplete", "name");
    expect(within(profile).getByLabelText(/^email/i)).toHaveAttribute("autocomplete", "email");
    expect(within(profile).getByLabelText(/current password/i)).toHaveAttribute("autocomplete", "current-password");
    expect(within(password).getByLabelText(/current password/i)).toHaveAttribute("autocomplete", "current-password");
    expect(within(password).getByLabelText(/^new password/i)).toHaveAttribute("autocomplete", "new-password");
    expect(within(password).getByLabelText(/confirm new password/i)).toHaveAttribute("autocomplete", "new-password");
  });

  it("uses 16px text on a phone so iOS does not zoom the page", () => {
    setup();
    const inputs = screen.getAllByLabelText(/name|email|password/i).filter((el) => el instanceof HTMLInputElement);
    expect(inputs).toHaveLength(6);
    for (const input of inputs) {
      expect(input.className).toContain("text-base");
    }
  });
});

describe("SettingsClient: confirming a new password", () => {
  it("says so as soon as the confirmation differs, before anything is submitted", async () => {
    const user = setup();
    await user.type(screen.getByLabelText(/^new password/i), "new-password-1");
    expect(screen.queryByText(/passwords don't match/i)).not.toBeInTheDocument();
    await user.type(screen.getByLabelText(/confirm new password/i), "new-pass");
    expect(screen.getByText(/passwords don't match/i)).toBeVisible();
  });

  it("stops saying so once they match", async () => {
    const user = setup();
    await user.type(screen.getByLabelText(/^new password/i), "new-password-1");
    await user.type(screen.getByLabelText(/confirm new password/i), "new-password-1");
    expect(screen.queryByText(/passwords don't match/i)).not.toBeInTheDocument();
  });

  it("ties the hint to the confirmation field for screen readers", async () => {
    const user = setup();
    await user.type(screen.getByLabelText(/^new password/i), "new-password-1");
    await user.type(screen.getByLabelText(/confirm new password/i), "x");
    const confirm = screen.getByLabelText(/confirm new password/i);
    expect(confirm).toHaveAttribute("aria-invalid", "true");
    expect(confirm).toHaveAccessibleDescription(/passwords don't match/i);
  });
});
