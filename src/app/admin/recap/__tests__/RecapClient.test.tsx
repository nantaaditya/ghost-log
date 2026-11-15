// @vitest-environment jsdom
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }) }));

import RecapClient from "../RecapClient";
import type { ReportData } from "@/types/report";

function report(health: ReportData["healthIndicator"], extra: Partial<ReportData> = {}): ReportData {
  return {
    reporterName: "x",
    weekId: "W43-10-2026",
    healthIndicator: health,
    escalations: [],
    productionHealth: [],
    techDebt: [],
    delivery: [],
    lookAhead: { priority1: "Ship it", priority2: "" },
    ghibah: "",
    ...extra,
  };
}

const ROSTER = [
  { id: "u1", name: "Amy" },
  { id: "u2", name: "Bob" },
  { id: "u3", name: "Cai" },
];

function renderRecap(memberRecaps: Parameters<typeof RecapClient>[0]["memberRecaps"], roster = ROSTER) {
  return render(
    <RecapClient weekId="W43-10-2026" weeks={["W43-10-2026", "W42-10-2026"]} memberRecaps={memberRecaps} roster={roster} trend={[]} />,
  );
}

describe("RecapClient", () => {
  it("measures submissions against the whole team, so a member who never submitted counts", () => {
    renderRecap([
      { userId: "u1", userName: "Amy", report: report("on-track") },
      { userId: "u2", userName: "Bob", report: report("at-risk") },
    ]);
    expect(screen.getByRole("region", { name: /week at a glance/i })).toHaveTextContent("2 of 3 submitted");
    expect(screen.getByText(/not submitted/i)).toBeVisible();
    expect(screen.getByText(/Cai/)).toBeVisible();
  });

  it("puts what needs attention before the numbers, and the numbers before the member list", () => {
    renderRecap([
      { userId: "u1", userName: "Amy", report: report("off-track") },
      { userId: "u2", userName: "Bob", report: report("on-track") },
    ]);
    const attention = screen.getByRole("heading", { name: /needs attention/i });
    const strip = screen.getByRole("region", { name: /week at a glance/i });
    const team = screen.getByRole("list", { name: /team status/i });
    expect(attention.compareDocumentPosition(strip) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(strip.compareDocumentPosition(team) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("lists the worst health first", () => {
    renderRecap([
      { userId: "u1", userName: "Amy", report: report("on-track") },
      { userId: "u2", userName: "Bob", report: report("off-track") },
    ]);
    const rows = screen.getAllByRole("listitem").filter((li) => li.closest('[aria-label="Team status"]'));
    expect(rows[0]).toHaveTextContent("Bob");
  });

  it("reports a file that could not be read as unreadable, not as missing", () => {
    renderRecap([
      { userId: "u1", userName: "Amy", report: report("on-track") },
      { userId: "u2", userName: "Bob", report: null },
    ]);
    expect(screen.getByText(/could not be read/i)).toBeVisible();
  });

  it("says so when nobody has submitted for the week, and does not offer an AI summary", () => {
    renderRecap([]);
    expect(screen.getByText(/no reports for this week/i)).toBeVisible();
    expect(screen.getByRole("button", { name: /ai summary/i })).toBeDisabled();
  });

  it("changes week through the selector", async () => {
    const user = userEvent.setup();
    renderRecap([{ userId: "u1", userName: "Amy", report: report("on-track") }]);
    await user.selectOptions(screen.getByRole("combobox", { name: /week/i }), "W42-10-2026");
    expect(push).toHaveBeenCalledWith("?week=W42-10-2026");
  });
});
