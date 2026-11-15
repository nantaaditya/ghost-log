// @vitest-environment jsdom
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";

import MemberRow, { type MemberReport } from "../MemberRow";
import type { User } from "@/lib/db/schema";

const user = (over: Partial<User> = {}): User =>
  ({
    id: "u1",
    name: "Amy Wijaya",
    email: "amy@example.com",
    role: "member",
    status: "active",
    createdAt: new Date("2026-01-01"),
    ...over,
  }) as User;

const report = (weekId: string, status: "submitted" | "draft"): MemberReport => ({
  id: weekId,
  weekId,
  status,
  submittedAt: status === "submitted" ? new Date("2026-10-26T12:00:00Z") : null,
  userId: "u1",
});

function setup(over: Partial<React.ComponentProps<typeof MemberRow>> = {}) {
  const handlers = { onResendInvite: vi.fn(), onResetPassword: vi.fn(), onToggleStatus: vi.fn() };
  const view = render(
    <ul>
      <MemberRow user={user()} reports={[]} resending={false} toggling={false} {...handlers} {...over} />
    </ul>,
  );
  return { ...handlers, ...view, click: userEvent.setup() };
}

describe("MemberRow: identity and status", () => {
  it("shows the name and email, with the initials hidden from screen readers", () => {
    const { container } = setup();
    expect(screen.getByText("Amy Wijaya")).toBeVisible();
    expect(screen.getByText("amy@example.com")).toBeVisible();
    expect(container.querySelector('[aria-hidden="true"]')).toHaveTextContent("AW");
  });

  it.each([
    ["active", "Active"],
    ["pending", "Invite pending"],
    ["inactive", "Inactive"],
  ] as const)("says a %s member is '%s' in words", (status, words) => {
    setup({ user: user({ status }) });
    expect(screen.getByText(words)).toBeVisible();
  });
});

describe("MemberRow: actions", () => {
  it("offers a pending member a resend, and reports which member", async () => {
    const { onResendInvite, click } = setup({ user: user({ status: "pending" }) });
    await click.click(screen.getByRole("button", { name: /resend invite/i }));
    expect(onResendInvite).toHaveBeenCalledWith("u1");
    expect(screen.queryByRole("button", { name: /^deactivate|^activate|send reset/i })).not.toBeInTheDocument();
  });

  it("offers an active member a password reset and deactivation", async () => {
    const { onResetPassword, onToggleStatus, click } = setup();
    await click.click(screen.getByRole("button", { name: /send reset/i }));
    expect(onResetPassword).toHaveBeenCalledWith("u1");
    await click.click(screen.getByRole("button", { name: /^deactivate/i }));
    expect(onToggleStatus).toHaveBeenCalledWith("u1", "active");
  });

  it("offers an inactive member activation only", async () => {
    const { onToggleStatus, click } = setup({ user: user({ status: "inactive" }) });
    await click.click(screen.getByRole("button", { name: /^activate/i }));
    expect(onToggleStatus).toHaveBeenCalledWith("u1", "inactive");
    expect(screen.queryByRole("button", { name: /send reset|resend/i })).not.toBeInTheDocument();
  });

  it("gives an admin no account actions", () => {
    setup({ user: user({ role: "admin" }) });
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("disables an action while it is in flight", () => {
    setup({ resending: true });
    expect(screen.getByRole("button", { name: /send reset/i })).toBeDisabled();
  });

  it("does not fade the destructive action", () => {
    const { container } = setup();
    expect(container.innerHTML).not.toMatch(/text-destructive\/\d+/);
  });
});

describe("MemberRow: recent reports", () => {
  it("links each submitted report by its week id", () => {
    setup({ reports: [report("W4-10-2026", "submitted")] });
    expect(screen.getByRole("link", { name: /W4-10-2026/ })).toHaveAttribute("href", "/admin/reports/u1/W4-10-2026");
  });

  it("shows a draft as plain text marked draft, not as a link", () => {
    setup({ reports: [report("W3-10-2026", "draft")] });
    expect(screen.queryByRole("link", { name: /W3-10-2026/ })).not.toBeInTheDocument();
    expect(screen.getByText("W3-10-2026")).toBeVisible();
    expect(screen.getByText(/draft/i)).toBeVisible();
  });

  it("says so when there are none this month", () => {
    setup();
    expect(screen.getByText(/no reports this month/i)).toBeVisible();
  });

  it("links to the member's full history", () => {
    setup();
    expect(screen.getByRole("link", { name: /history/i })).toHaveAttribute("href", "/admin/members/u1");
  });

  it("never hides a link behind hover, which a phone cannot do", () => {
    const { container } = setup({ reports: [report("W4-10-2026", "submitted")] });
    expect(container.innerHTML).not.toContain("opacity-0");
    expect(container.innerHTML).not.toContain("group-hover:opacity");
  });

  it("sets week ids in the mono face", () => {
    setup({ reports: [report("W4-10-2026", "submitted")] });
    expect(screen.getByText("W4-10-2026")).toHaveClass("font-mono");
  });
});
