// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";

vi.mock("sonner", () => ({
  toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }),
}));

import { toast } from "sonner";
import ReportForm from "../ReportForm";
import type { ReportData } from "@/types/report";

/** The redesigned form's behaviour. The submit contract itself is pinned in ReportForm.test.tsx. */

const WEEK = "W43-10-2026";

const BASE: ReportData = {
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
      jiraLinks: [],
    },
  ],
  productionHealth: [],
  techDebt: [],
  delivery: [],
  lookAhead: { priority1: "", priority2: "" },
  ghibah: "",
};

function setup(initial: Partial<ReportData> = BASE) {
  const onSubmit = vi.fn().mockResolvedValue(undefined);
  const user = userEvent.setup();
  render(<ReportForm reporterName="Rina" weekId={WEEK} initial={initial} onSubmit={onSubmit} />);
  return { onSubmit, user };
}

async function submitAndRead(user: ReturnType<typeof userEvent.setup>, onSubmit: ReturnType<typeof vi.fn>) {
  await user.click(screen.getByRole("button", { name: /submit report/i }));
  await waitFor(() => expect(onSubmit).toHaveBeenCalled());
  return onSubmit.mock.calls[0][0] as ReportData;
}

beforeEach(() => {
  localStorage.clear();
  vi.mocked(toast).mockClear();
});

describe("overall health", () => {
  it("is a three-option control, showing the saved value as selected", () => {
    setup();
    const group = screen.getByRole("radiogroup", { name: /overall health/i });
    expect(within(group).getAllByRole("radio")).toHaveLength(3);
    expect(within(group).getByRole("radio", { name: "At risk" })).toBeChecked();
  });

  it("changes with one tap and submits the new value", async () => {
    const { onSubmit, user } = setup();
    await user.click(screen.getByRole("radio", { name: "Off track" }));
    expect((await submitAndRead(user, onSubmit)).healthIndicator).toBe("off-track");
  });
});

describe("delivery status", () => {
  it("is set with one tap on the item, not through a dropdown", async () => {
    const { onSubmit, user } = setup({ ...BASE, escalations: [] });
    await user.click(screen.getByRole("button", { name: /add delivery item/i }));
    await user.click(screen.getByRole("radio", { name: "Missed" }));
    expect((await submitAndRead(user, onSubmit)).delivery[0].sprintGoalStatus).toBe("Missed");
  });

  it("starts a new delivery item as Ongoing", async () => {
    setup({ ...BASE, escalations: [] });
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: /add delivery item/i }));
    expect(screen.getByRole("radio", { name: "Ongoing" })).toBeChecked();
  });
});

describe("removing an item", () => {
  it("has a named remove button per item, and removes it", async () => {
    const { onSubmit, user } = setup();
    await user.click(screen.getByRole("button", { name: "Remove escalation 1" }));
    expect(screen.queryByDisplayValue("Settlement delay")).not.toBeInTheDocument();
    expect((await submitAndRead(user, onSubmit)).escalations).toEqual([]);
  });

  it("offers Undo, which brings back the item with everything typed into it", async () => {
    const { onSubmit, user } = setup();
    await user.click(screen.getByRole("button", { name: "Remove escalation 1" }));

    const options = vi.mocked(toast).mock.calls[0][1] as { action: { label: string; onClick: () => void } };
    expect(options.action.label).toBe("Undo");
    options.action.onClick();

    expect(await screen.findByDisplayValue("Settlement delay")).toBeInTheDocument();
    expect((await submitAndRead(user, onSubmit)).escalations).toEqual(BASE.escalations);
  });
});

describe("an empty list", () => {
  it("says so quietly and offers the add button", () => {
    setup({ ...BASE, escalations: [] });
    expect(screen.getByText(/no escalations this week/i)).toBeVisible();
    expect(screen.getByRole("button", { name: /add escalation/i })).toBeVisible();
  });
});

describe("items collapse to one line", () => {
  it("shows a summary in the header and hides the fields when collapsed", async () => {
    const { user } = setup();
    const header = screen.getByRole("button", { name: /Cards · Acme — Settlement delay/ });
    expect(header).toHaveAttribute("aria-expanded", "true");
    await user.click(header);
    expect(header).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByPlaceholderText("Problem (BLUF)")).not.toBeVisible();
  });

  it("still submits what is in a collapsed item", async () => {
    const { onSubmit, user } = setup();
    await user.click(screen.getByRole("button", { name: /Cards · Acme — Settlement delay/ }));
    expect((await submitAndRead(user, onSubmit)).escalations).toEqual(BASE.escalations);
  });
});

describe("labels and headings", () => {
  it("gives every field of an item a visible label, not only a placeholder", () => {
    setup();
    for (const label of [/^Project/, /^Topic/, /^Problem/, /^Impact/, /^Actions taken/, /^Ask/]) {
      expect(screen.getByLabelText(label)).toBeInTheDocument();
    }
  });

  it("carries no emoji in any section heading", () => {
    setup();
    const emoji = /\p{Extended_Pictographic}/u;
    for (const heading of screen.getAllByRole("heading")) {
      expect(heading.textContent ?? "", heading.textContent ?? "").not.toMatch(emoji);
    }
  });
});

describe("section navigation", () => {
  it("lists every section and counts the items in the ones that have some", () => {
    setup();
    const nav = screen.getByRole("navigation", { name: /report sections/i });
    for (const name of [/health/i, /escalations/i, /production/i, /tech debt/i, /delivery/i, /look ahead/i, /ghibah/i]) {
      expect(within(nav).getByRole("link", { name })).toBeInTheDocument();
    }
    expect(within(nav).getByRole("link", { name: /escalations, 1 item/i })).toBeInTheDocument();
  });

  it("updates the count as items are added", async () => {
    const { user } = setup();
    await user.click(screen.getByRole("button", { name: /add incident/i }));
    const nav = screen.getByRole("navigation", { name: /report sections/i });
    expect(within(nav).getByRole("link", { name: /production, 1 item/i })).toBeInTheDocument();
  });
});

describe("a draft that cannot be read", () => {
  it("is ignored: the form opens empty instead of crashing", () => {
    localStorage.setItem(`report-draft-${WEEK}`, "{not json");
    const onSubmit = vi.fn();
    render(<ReportForm reporterName="Rina" weekId={WEEK} onSubmit={onSubmit} />);
    expect(screen.getByRole("button", { name: /submit report/i })).toBeVisible();
    expect(screen.queryByText(/draft restored/i)).not.toBeInTheDocument();
  });
});

describe("submit bar", () => {
  it("keeps the submit button in a bar that stays on screen", () => {
    setup();
    const bar = screen.getByRole("button", { name: /submit report/i }).closest("[data-submit-bar]");
    expect(bar).not.toBeNull();
  });

  it("announces a submit error where the person is looking", async () => {
    const onSubmit = vi.fn().mockRejectedValue(new Error("Could not reach OneDrive"));
    const user = userEvent.setup();
    render(<ReportForm reporterName="Rina" weekId={WEEK} initial={BASE} onSubmit={onSubmit} />);
    await user.click(screen.getByRole("button", { name: /submit report/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not reach OneDrive");
  });
});
