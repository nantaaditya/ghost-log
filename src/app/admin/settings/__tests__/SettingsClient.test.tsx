// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";

const signOut = vi.fn();
vi.mock("next-auth/react", () => ({ signOut: (...args: unknown[]) => signOut(...args) }));
vi.mock("sonner", () => ({
  toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }),
}));

import { toast } from "sonner";
import SettingsClient from "../SettingsClient";

/**
 * Characterisation of the settings screen's behaviour: what it sends for a profile or password change and
 * how it reacts. Written against the screen before its redesign; the markup may change, these must not.
 */

const fetchMock = vi.fn();

function setup() {
  const user = userEvent.setup();
  render(<SettingsClient name="Nanta" email="nanta@example.com" />);
  return user;
}

const field = (label: RegExp, index = 0) => screen.getAllByLabelText(label)[index];

function reply(body: Record<string, unknown>) {
  fetchMock.mockResolvedValueOnce({ json: async () => body });
}

beforeEach(() => {
  fetchMock.mockReset();
  signOut.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  vi.mocked(toast.success).mockClear();
  vi.mocked(toast.error).mockClear();
});

describe("SettingsClient: profile", () => {
  it("starts with the current name and email, and nothing to save", () => {
    setup();
    expect(field(/display name/i)).toHaveValue("Nanta");
    expect(field(/^email/i)).toHaveValue("nanta@example.com");
    expect(screen.getByRole("button", { name: /save profile/i })).toBeDisabled();
  });

  it("enables saving once the name changes, and sends only what changed with the password", async () => {
    reply({ success: true });
    const user = setup();
    await user.clear(field(/display name/i));
    await user.type(field(/display name/i), "Nanta P");
    await user.type(field(/current password/i, 0), "old-password-1");
    await user.click(screen.getByRole("button", { name: /save profile/i }));

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/admin/profile");
    expect(init.method).toBe("PATCH");
    expect(JSON.parse(init.body)).toEqual({ currentPassword: "old-password-1", name: "Nanta P" });
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Profile updated"));
    expect(field(/current password/i, 0)).toHaveValue("");
  });

  it("warns that changing the email signs you out", async () => {
    const user = setup();
    expect(screen.queryByText(/will sign you out/i)).not.toBeInTheDocument();
    await user.clear(field(/^email/i));
    await user.type(field(/^email/i), "new@example.com");
    expect(screen.getByText(/will sign you out/i)).toBeVisible();
  });

  it("signs out after an email change the server says needs a new login", async () => {
    reply({ success: true, requiresRelogin: true });
    const user = setup();
    await user.clear(field(/^email/i));
    await user.type(field(/^email/i), "new@example.com");
    await user.type(field(/current password/i, 0), "old-password-1");
    await user.click(screen.getByRole("button", { name: /save profile/i }));

    await waitFor(() => expect(signOut).toHaveBeenCalledWith({ callbackUrl: "/signin" }));
    expect(toast.success).toHaveBeenCalledWith("Email updated — signing you out");
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
      currentPassword: "old-password-1",
      email: "new@example.com",
    });
  });

  it("shows the server's reason when saving fails, and keeps the password typed", async () => {
    reply({ success: false, error: "Current password is incorrect" });
    const user = setup();
    await user.type(field(/display name/i), "x");
    await user.type(field(/current password/i, 0), "wrong-password");
    await user.click(screen.getByRole("button", { name: /save profile/i }));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Current password is incorrect"));
    expect(field(/current password/i, 0)).toHaveValue("wrong-password");
  });
});

describe("SettingsClient: password", () => {
  async function fillPasswords(user: ReturnType<typeof userEvent.setup>, current: string, next: string, confirm: string) {
    await user.type(field(/current password/i, 1), current);
    await user.type(screen.getByLabelText(/^new password/i), next);
    await user.type(screen.getByLabelText(/confirm new password/i), confirm);
  }

  it("refuses a confirmation that does not match, without calling the server", async () => {
    const user = setup();
    await fillPasswords(user, "old-password-1", "new-password-1", "new-password-2");
    await user.click(screen.getByRole("button", { name: /update password/i }));
    expect(toast.error).toHaveBeenCalledWith("New passwords do not match");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("sends the current and new password, then clears all three fields", async () => {
    reply({ success: true });
    const user = setup();
    await fillPasswords(user, "old-password-1", "new-password-1", "new-password-1");
    await user.click(screen.getByRole("button", { name: /update password/i }));

    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
      currentPassword: "old-password-1",
      newPassword: "new-password-1",
    });
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Password updated"));
    expect(field(/current password/i, 1)).toHaveValue("");
    expect(screen.getByLabelText(/^new password/i)).toHaveValue("");
    expect(screen.getByLabelText(/confirm new password/i)).toHaveValue("");
  });

  it("shows the server's reason when the password change fails", async () => {
    reply({ success: false, error: "Password too weak" });
    const user = setup();
    await fillPasswords(user, "old-password-1", "new-password-1", "new-password-1");
    await user.click(screen.getByRole("button", { name: /update password/i }));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Password too weak"));
  });
});
