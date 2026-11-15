// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";

vi.mock("sonner", () => ({
  toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }),
}));

import ReportForm from "../ReportForm";
import type { ReportData } from "@/types/report";

/**
 * Characterisation of the report form's contract: what it hands to `onSubmit` (which becomes the
 * stored Markdown in OneDrive), how drafts behave, and the names of the controls other code and
 * users rely on. These were written against the form before the redesign and must keep passing.
 */

const WEEK = "W43-10-2026";
const DRAFT_KEY = `report-draft-${WEEK}`;

const FULL: ReportData = {
  reporterName: "Rina",
  weekId: WEEK,
  healthIndicator: "at-risk",
  escalations: [
    {
      project: "Cards · Acme",
      topic: "Settlement delay",
      problem: "Batch fails nightly",
      impact: "Merchants paid late",
      actionsTaken: "Retried manually",
      ask: "Approve vendor call",
      jiraLinks: ["https://jira.example.com/browse/CARD-1"],
    },
  ],
  productionHealth: [
    {
      project: "Ledger",
      topic: "Latency spike",
      problem: "p99 over 2s",
      impact: "Slow statements",
      rootCause: "Missing index",
      nextAction: "Add index",
      jiraLinks: [],
    },
  ],
  techDebt: [
    {
      project: "Gateway",
      debtType: "Debt Incurred",
      description: "Hard-coded retry limit",
      mitigation: "Move to config",
      jiraLinks: [],
    },
  ],
  delivery: [
    {
      project: "Wallet",
      sprintGoalStatus: "Missed",
      progress: "60% done",
      nextSteps: "Finish API",
      risks: "Vendor sandbox down",
      jiraLinks: [],
    },
  ],
  lookAhead: { priority1: "Ship settlement fix", priority2: "Plan Q1" },
  ghibah: "Team lunch was great",
};

function setup(props: Partial<React.ComponentProps<typeof ReportForm>> = {}) {
  const onSubmit = vi.fn().mockResolvedValue(undefined);
  const user = userEvent.setup();
  render(<ReportForm reporterName="Rina" weekId={WEEK} onSubmit={onSubmit} {...props} />);
  return { onSubmit, user };
}

async function submit(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("button", { name: /submit report/i }));
}

beforeEach(() => {
  localStorage.clear();
});

describe("ReportForm: what it submits", () => {
  it("hands over an existing report exactly as it was given", async () => {
    const { onSubmit, user } = setup({ initial: FULL });
    await submit(user);
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onSubmit.mock.calls[0][0]).toEqual(FULL);
  });

  it("submits empty lists and the defaults when nothing is filled in", async () => {
    const { onSubmit, user } = setup();
    await submit(user);
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onSubmit.mock.calls[0][0]).toEqual({
      reporterName: "Rina",
      weekId: WEEK,
      healthIndicator: "on-track",
      escalations: [],
      productionHealth: [],
      techDebt: [],
      delivery: [],
      lookAhead: { priority1: "", priority2: "" },
      ghibah: "",
    });
  });

  it("submits the two look-ahead priorities and the casual note that were typed", async () => {
    const { onSubmit, user } = setup();
    await user.type(screen.getByPlaceholderText("What is the top priority next week?"), "Ship it");
    await user.type(screen.getByPlaceholderText("What is the second priority next week?"), "Plan Q1");
    await user.type(screen.getByPlaceholderText(/cerita seru minggu ini/i), "Good week");
    await submit(user);
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    const sent = onSubmit.mock.calls[0][0] as ReportData;
    expect(sent.lookAhead).toEqual({ priority1: "Ship it", priority2: "Plan Q1" });
    expect(sent.ghibah).toBe("Good week");
  });
});

describe("ReportForm: adding an item to each list", () => {
  const CASES = [
    {
      key: "escalations",
      add: /add escalation/i,
      typed: [
        ["Product · Client", "Cards · Acme"],
        ["Topic", "Settlement"],
        ["Problem (BLUF)", "Batch fails"],
        ["Impact", "Late payouts"],
        ["Actions taken", "Retried"],
        ["Ask (what do you need?)", "Vendor call"],
      ],
      expected: {
        project: "Cards · Acme",
        topic: "Settlement",
        problem: "Batch fails",
        impact: "Late payouts",
        actionsTaken: "Retried",
        ask: "Vendor call",
        jiraLinks: [],
      },
    },
    {
      key: "productionHealth",
      add: /add incident/i,
      typed: [
        ["Product · Client", "Ledger"],
        ["Topic", "Latency"],
        ["Problem (BLUF)", "p99 high"],
        ["Impact", "Slow"],
        ["Root cause", "Index"],
        ["Next action", "Add index"],
      ],
      expected: {
        project: "Ledger",
        topic: "Latency",
        problem: "p99 high",
        impact: "Slow",
        rootCause: "Index",
        nextAction: "Add index",
        jiraLinks: [],
      },
    },
    {
      key: "techDebt",
      add: /add tech debt/i,
      typed: [
        ["Product · Client", "Gateway"],
        ["Type (e.g. Debt Incurred)", "Debt Paid"],
        ["Description", "Removed hard-coded limit"],
        ["Proposed mitigation", "Config flag"],
      ],
      expected: {
        project: "Gateway",
        debtType: "Debt Paid",
        description: "Removed hard-coded limit",
        mitigation: "Config flag",
        jiraLinks: [],
      },
    },
    {
      key: "delivery",
      add: /add delivery item/i,
      typed: [
        ["Product · Client", "Wallet"],
        ["Progress", "60% done"],
        ["Next steps", "Finish API"],
        ["Risks (optional)", "Sandbox down"],
      ],
      expected: {
        project: "Wallet",
        sprintGoalStatus: "Ongoing",
        progress: "60% done",
        nextSteps: "Finish API",
        risks: "Sandbox down",
        jiraLinks: [],
      },
    },
  ] as const;

  it.each(CASES)("$key: submits the typed item, with its list defaults", async ({ key, add, typed, expected }) => {
    const { onSubmit, user } = setup();
    await user.click(screen.getByRole("button", { name: add }));
    for (const [placeholder, value] of typed) {
      await user.type(screen.getByPlaceholderText(placeholder), value);
    }
    await submit(user);
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    const sent = onSubmit.mock.calls[0][0] as ReportData;
    expect(sent[key]).toEqual([expected]);
  });

  it("collects a Jira link typed into an item", async () => {
    const { onSubmit, user } = setup();
    await user.click(screen.getByRole("button", { name: /add escalation/i }));
    await user.click(screen.getByRole("button", { name: /add jira link/i }));
    await user.type(screen.getByPlaceholderText(/jira\.example\.com/), "https://jira.example.com/browse/X-9");
    await submit(user);
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect((onSubmit.mock.calls[0][0] as ReportData).escalations[0].jiraLinks).toEqual([
      "https://jira.example.com/browse/X-9",
    ]);
  });
});

describe("ReportForm: drafts", () => {
  it("restores a draft saved for this week and says so", async () => {
    localStorage.setItem(DRAFT_KEY, JSON.stringify({ ...FULL, ghibah: "From my draft" }));
    setup();
    expect(await screen.findByText(/draft restored/i)).toBeVisible();
    expect(screen.getByPlaceholderText(/cerita seru minggu ini/i)).toHaveValue("From my draft");
  });

  it("does not restore a draft when editing an existing report", () => {
    localStorage.setItem(DRAFT_KEY, JSON.stringify({ ...FULL, ghibah: "From my draft" }));
    setup({ initial: FULL });
    expect(screen.queryByText(/draft restored/i)).not.toBeInTheDocument();
    expect(screen.getByPlaceholderText(/cerita seru minggu ini/i)).toHaveValue("Team lunch was great");
  });

  it("saves a draft to this browser a couple of seconds after typing", async () => {
    const { user } = setup();
    await user.type(screen.getByPlaceholderText(/cerita seru minggu ini/i), "Halfway there");
    await waitFor(() => expect(localStorage.getItem(DRAFT_KEY)).toContain("Halfway there"), { timeout: 4000 });
    expect(await screen.findByText(/auto-saved/i)).toBeVisible();
  });

  it("clears the draft after a successful submit", async () => {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(FULL));
    const { onSubmit, user } = setup();
    await screen.findByText(/draft restored/i);
    await submit(user);
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    await waitFor(() => expect(localStorage.getItem(DRAFT_KEY)).toBeNull());
  });

  it("keeps the draft and shows the error when submitting fails", async () => {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(FULL));
    const onSubmit = vi.fn().mockRejectedValue(new Error("OneDrive is not connected"));
    const { user } = setup({ onSubmit });
    await screen.findByText(/draft restored/i);
    await submit(user);
    expect(await screen.findByText("OneDrive is not connected")).toBeVisible();
    expect(localStorage.getItem(DRAFT_KEY)).not.toBeNull();
  });
});

describe("ReportForm: preview and navigation", () => {
  it("shows the report as it will be stored when the Preview tab is opened", async () => {
    const { user } = setup({ initial: FULL });
    await user.click(screen.getByRole("tab", { name: /preview/i }));
    expect(await screen.findByText(/weekly engineering report/i)).toBeVisible();
    expect(screen.getByText(/Settlement delay/)).toBeVisible();
  });

  it("offers a back link when given one", () => {
    setup({ backHref: "/dashboard-back" });
    expect(screen.getByRole("link", { name: /back/i })).toHaveAttribute("href", "/dashboard-back");
  });
});
