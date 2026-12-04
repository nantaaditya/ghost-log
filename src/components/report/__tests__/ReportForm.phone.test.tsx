// @vitest-environment jsdom
import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import { MotionGlobalConfig } from "motion/react";

vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }) }));
const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

import { toast } from "sonner";
import ReportForm from "../ReportForm";
import NewReportClient from "@/app/report/new/NewReportClient";
import { getCurrentWeekId } from "@/lib/week/iso-week";

const WEEK = "W43-10-2026";
const DRAFT = {
  reporterName: "Rina",
  weekId: WEEK,
  healthIndicator: "off-track",
  escalations: [],
  productionHealth: [],
  techDebt: [],
  delivery: [],
  lookAhead: { priority1: "Ship settlement fix", priority2: "" },
  ghibah: "",
};

type ToastOptions = { action: { label: string; onClick: () => void } };
const toastCall = (title: string) => vi.mocked(toast).mock.calls.find(([message]) => message === title);
const action = (title: string) => (toastCall(title)![1] as unknown as ToastOptions).action;
const priority = () => screen.getByLabelText(/priority 1/i);

beforeAll(() => {
  MotionGlobalConfig.skipAnimations = true;
});
beforeEach(() => {
  localStorage.clear();
  push.mockReset();
  vi.mocked(toast).mockClear();
  vi.mocked(toast.success).mockClear();
});
afterEach(() => vi.unstubAllGlobals());

describe("submitting a new report", () => {
  it("raises exactly one success message", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ json: async () => ({ success: true }) }));
    const user = userEvent.setup();
    render(<NewReportClient reporterName="Rina" />);
    await user.click(screen.getByRole("button", { name: /submit report/i }));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/"));
    expect(toast.success).toHaveBeenCalledTimes(1);
    expect(vi.mocked(toast.success).mock.calls[0]).toEqual(["Report submitted", { description: getCurrentWeekId() }]);
  });
});

describe("a restored draft", () => {
  async function restore() {
    localStorage.setItem(`report-draft-${WEEK}`, JSON.stringify(DRAFT));
    render(<ReportForm reporterName="Rina" weekId={WEEK} onSubmit={vi.fn()} />);
    await waitFor(() => expect(priority()).toHaveValue("Ship settlement fix"));
    await waitFor(() => expect(toastCall("Draft restored")).toBeDefined());
  }

  it("is announced once, with a way to start fresh", async () => {
    await restore();
    expect(vi.mocked(toast).mock.calls.filter(([m]) => m === "Draft restored")).toHaveLength(1);
    expect(action("Draft restored").label).toBe("Start fresh");
  });

  it("can be thrown away, and brought back with Undo", async () => {
    await restore();
    act(() => action("Draft restored").onClick());
    expect(priority()).toHaveValue("");
    expect(screen.queryByText("Draft restored")).not.toBeInTheDocument();
    expect(action("Draft discarded").label).toBe("Undo");
    act(() => action("Draft discarded").onClick());
    expect(priority()).toHaveValue("Ship settlement fix");
    expect(screen.getByRole("radio", { name: "Off track" })).toBeChecked();
  });

  it("says nothing when there was no draft", async () => {
    render(<ReportForm reporterName="Rina" weekId={WEEK} onSubmit={vi.fn()} />);
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(toastCall("Draft restored")).toBeUndefined();
  });
});

describe("section navigation", () => {
  it("marks where you are, starting at the top, and follows a tap", async () => {
    const user = userEvent.setup();
    render(<ReportForm reporterName="Rina" weekId={WEEK} onSubmit={vi.fn()} />);
    expect(screen.getByRole("link", { name: "Health" })).toHaveAttribute("aria-current", "location");
    await user.click(screen.getByRole("link", { name: "Ghibah" }));
    expect(screen.getByRole("link", { name: "Ghibah" })).toHaveAttribute("aria-current", "location");
    expect(screen.getByRole("link", { name: "Health" })).not.toHaveAttribute("aria-current");
  });

  it("follows the page as it scrolls", () => {
    let report: (entries: { target: Element; isIntersecting: boolean }[]) => void = () => {};
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(callback: typeof report) {
          report = callback;
        }
        observe() {}
        disconnect() {}
      },
    );
    render(<ReportForm reporterName="Rina" weekId={WEEK} onSubmit={vi.fn()} />);
    act(() => report([{ target: document.getElementById("section-lookAhead")!, isIntersecting: true }]));
    expect(screen.getByRole("link", { name: "Look ahead" })).toHaveAttribute("aria-current", "location");
  });
});

describe("report items on a phone", () => {
  async function addEscalation() {
    const user = userEvent.setup();
    render(<ReportForm reporterName="Rina" weekId={WEEK} onSubmit={vi.fn()} />);
    await user.click(screen.getByRole("button", { name: /add escalation/i }));
    return user;
  }

  it("keeps vertical scrolling on the swipeable row", async () => {
    await addEscalation();
    expect(screen.getByTestId("item-row").style.touchAction).toBe("pan-y");
  });

  it("keeps a visible Remove button, so swiping is never the only way", async () => {
    await addEscalation();
    expect(screen.getByRole("button", { name: "Remove escalation 1" }).className).toContain("size-11");
  });

  it("makes Add a full-width, thumb-sized button", () => {
    render(<ReportForm reporterName="Rina" weekId={WEEK} onSubmit={vi.fn()} />);
    const add = screen.getByRole("button", { name: /add escalation/i });
    expect(add.className).toContain("h-11");
    expect(add.className).toContain("w-full");
  });
});

describe("pressed states", () => {
  it("answers a finger on the section chips and item rows, since the tap flash is gone", async () => {
    const user = userEvent.setup();
    render(<ReportForm reporterName="Rina" weekId={WEEK} onSubmit={vi.fn()} />);
    expect(screen.getByRole("link", { name: "Ghibah" }).className).toContain("active:");
    await user.click(screen.getByRole("button", { name: /add escalation/i }));
    expect(screen.getByTestId("item-row").querySelector("button")!.className).toContain("active:");
  });
});

describe("the submit bar", () => {
  it("is a translucent bar with a full-width button on a phone", () => {
    render(<ReportForm reporterName="Rina" weekId={WEEK} onSubmit={vi.fn()} />);
    expect(document.querySelector("[data-submit-bar]")).toHaveClass("material");
    expect(screen.getByRole("button", { name: /submit report/i }).className).toContain("w-full");
  });
});

describe("on a wide screen", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("shows the preview beside the editor and drops the tabs", async () => {
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: query.includes("1280px"), addEventListener() {}, removeEventListener() {} }));
    const user = userEvent.setup();
    render(<ReportForm reporterName="Rina" weekId={WEEK} onSubmit={vi.fn()} />);
    const preview = screen.getByRole("complementary", { name: "Live preview" });
    expect(screen.queryByRole("tab", { name: /preview/i })).not.toBeInTheDocument();
    await user.type(screen.getByLabelText(/priority 1/i), "Ship settlement fix");
    expect(preview).toHaveTextContent("Ship settlement fix");
    // The file's metadata block is for the stored Markdown, not for a reader.
    expect(preview).not.toHaveTextContent("tags:");
  });

  it("keeps the tabs on anything narrower", () => {
    render(<ReportForm reporterName="Rina" weekId={WEEK} onSubmit={vi.fn()} />);
    expect(screen.getByRole("tab", { name: /preview/i })).toBeInTheDocument();
    expect(screen.queryByRole("complementary", { name: "Live preview" })).not.toBeInTheDocument();
  });
});
