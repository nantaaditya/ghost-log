// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";

vi.mock("sonner", () => ({
  toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }),
}));
vi.mock("@/components/theme/ThemeToggle", () => ({ ThemeToggle: () => null }));

import { toast } from "sonner";
import AdminClient from "../AdminClient";
import type { User } from "@/lib/db/schema";

/**
 * Characterisation of the admin home's behaviour: what it sends to the API for each action and how the
 * list reacts. Written against the page before its redesign; the markup may change, these must not.
 */

const user = (over: Partial<User> & Pick<User, "id" | "name" | "email">): User =>
  ({ role: "member", status: "active", createdAt: new Date("2026-01-01"), ...over }) as User;

const AMY = user({ id: "u1", name: "Amy Wijaya", email: "amy@example.com", status: "active" });
const BOB = user({ id: "u2", name: "Bob Santoso", email: "bob@example.com", status: "pending" });
const CAI = user({ id: "u3", name: "Cai Lim", email: "cai@example.com", status: "inactive" });
const ROOT = user({ id: "u0", name: "Root Admin", email: "root@example.com", role: "admin", status: "active" });

const report = (id: string, userId: string, weekId: string, status: string) => ({
  id,
  weekId,
  status,
  submittedAt: status === "submitted" ? new Date("2026-10-26T09:00:00Z") : null,
  updatedAt: new Date("2026-10-26T09:00:00Z"),
  userId,
  userName: "x",
  userEmail: "x@example.com",
});

const fetchMock = vi.fn();

function setup(props: Partial<React.ComponentProps<typeof AdminClient>> = {}) {
  const user = userEvent.setup();
  const view = render(
    <AdminClient
      users={[ROOT, AMY, BOB, CAI]}
      recentReports={[]}
      onedriveConnected={false}
      {...props}
    />,
  );
  return { user, ...view };
}

function ok(data: unknown = {}) {
  fetchMock.mockResolvedValueOnce({ json: async () => ({ success: true, data }) });
}
function fail(error: string) {
  fetchMock.mockResolvedValueOnce({ json: async () => ({ success: false, error }) });
}

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  vi.mocked(toast.success).mockClear();
  vi.mocked(toast.error).mockClear();
});

describe("AdminClient: team list", () => {
  it("lists every member with their email", () => {
    setup();
    for (const person of [ROOT, AMY, BOB, CAI]) {
      expect(screen.getByText(person.name)).toBeVisible();
      expect(screen.getByText(person.email)).toBeVisible();
    }
  });

  it("offers only the actions that fit each member's status", () => {
    setup();
    expect(screen.getAllByRole("button", { name: /resend invite/i })).toHaveLength(1); // Bob, pending
    expect(screen.getAllByRole("button", { name: /send reset/i })).toHaveLength(1); // Amy, active
    expect(screen.getAllByRole("button", { name: /^deactivate/i })).toHaveLength(1); // Amy
    expect(screen.getAllByRole("button", { name: /^activate/i })).toHaveLength(1); // Cai, inactive
  });

  it("gives an admin no account actions", () => {
    setup({ users: [ROOT] });
    expect(screen.queryByRole("button", { name: /resend|reset|activate/i })).not.toBeInTheDocument();
  });

  it("links a submitted report to its page and says so when there are none", () => {
    const { container } = setup({
      recentReports: [report("r1", "u1", "W4-10-2026", "submitted"), report("r2", "u1", "W3-10-2026", "draft")],
    });
    expect(container.querySelector('a[href="/admin/reports/u1/W4-10-2026"]')).not.toBeNull();
    // a draft is not something an admin can open
    expect(container.querySelector('a[href="/admin/reports/u1/W3-10-2026"]')).toBeNull();
    expect(screen.getAllByText(/no reports this month/i).length).toBeGreaterThan(0);
  });

  it("links each member to their full history", () => {
    const { container } = setup();
    expect(container.querySelector('a[href="/admin/members/u1"]')).not.toBeNull();
  });
});

describe("AdminClient: account actions", () => {
  it("resends an invite to a pending member", async () => {
    ok();
    const { user } = setup();
    await user.click(screen.getByRole("button", { name: /resend invite/i }));
    expect(fetchMock).toHaveBeenCalledWith("/api/admin/users/u2/resend-invite", { method: "POST" });
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Invite resent"));
  });

  it("sends a password reset to an active member", async () => {
    ok();
    const { user } = setup();
    await user.click(screen.getByRole("button", { name: /send reset/i }));
    expect(fetchMock).toHaveBeenCalledWith("/api/admin/users/u1/resend-reset", { method: "POST" });
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Password reset sent"));
  });

  it("deactivates an active member, then offers to activate them again", async () => {
    ok();
    const { user } = setup({ users: [AMY] });
    await user.click(screen.getByRole("button", { name: /^deactivate/i }));
    expect(fetchMock).toHaveBeenCalledWith("/api/admin/users/u1", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "inactive" }),
    });
    expect(await screen.findByRole("button", { name: /^activate/i })).toBeVisible();
    expect(toast.success).toHaveBeenCalledWith("User deactivated");
  });

  it("activates an inactive member", async () => {
    ok();
    const { user } = setup({ users: [CAI] });
    await user.click(screen.getByRole("button", { name: /^activate/i }));
    expect(fetchMock).toHaveBeenCalledWith("/api/admin/users/u3", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "active" }),
    });
    expect(await screen.findByRole("button", { name: /^deactivate/i })).toBeVisible();
  });

  it("leaves the member as they were when the server refuses", async () => {
    fail("nope");
    const { user } = setup({ users: [AMY] });
    await user.click(screen.getByRole("button", { name: /^deactivate/i }));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Failed to update user"));
    expect(screen.getByRole("button", { name: /^deactivate/i })).toBeVisible();
  });

  it("says so when the network fails", async () => {
    fetchMock.mockRejectedValueOnce(new Error("offline"));
    const { user } = setup({ users: [AMY] });
    await user.click(screen.getByRole("button", { name: /send reset/i }));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Network error"));
  });
});

describe("AdminClient: invite", () => {
  it("sends the name and email, then clears the form", async () => {
    ok();
    const { user } = setup();
    await user.type(screen.getByLabelText(/^name/i), "Budi");
    await user.type(screen.getByLabelText(/^email/i), "budi@example.com");
    await user.click(screen.getByRole("button", { name: /^send invite$/i }));
    expect(fetchMock).toHaveBeenCalledWith("/api/admin/invite", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "budi@example.com", name: "Budi" }),
    });
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Invite sent to budi@example.com"));
    expect(screen.getByLabelText(/^name/i)).toHaveValue("");
    expect(screen.getByLabelText(/^email/i)).toHaveValue("");
  });

  it("shows the server's reason and keeps what was typed when the invite fails", async () => {
    fail("Email already invited");
    const { user } = setup();
    await user.type(screen.getByLabelText(/^name/i), "Budi");
    await user.type(screen.getByLabelText(/^email/i), "budi@example.com");
    await user.click(screen.getByRole("button", { name: /^send invite$/i }));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Email already invited"));
    expect(screen.getByLabelText(/^name/i)).toHaveValue("Budi");
  });
});

describe("AdminClient: OneDrive", () => {
  it("says whether OneDrive is connected and offers the matching action", () => {
    const { unmount } = setup({ onedriveConnected: false });
    expect(screen.getByText("Not connected")).toBeVisible();
    expect(screen.getByRole("button", { name: "Connect" })).toBeVisible();
    unmount();

    setup({ onedriveConnected: true });
    expect(screen.getByText("Connected")).toBeVisible();
    expect(screen.getByRole("button", { name: "Re-authorize" })).toBeVisible();
  });

  it("explains a failed authorization", () => {
    setup({ onedriveStatus: "error" });
    expect(screen.getByText("Authorization failed.")).toBeVisible();
  });
});
