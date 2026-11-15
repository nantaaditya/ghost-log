import { describe, it, expect } from "vitest";
import { deriveRecap, type RecapMember } from "../recap";
import type { HealthIndicator, ReportData } from "@/types/report";

function report(health: HealthIndicator, extra: Partial<ReportData> = {}): ReportData {
  return {
    reporterName: "x",
    weekId: "W43-10-2026",
    healthIndicator: health,
    escalations: [],
    productionHealth: [],
    techDebt: [],
    delivery: [],
    lookAhead: { priority1: "", priority2: "" },
    ghibah: "",
    ...extra,
  };
}

const escalation = (project: string, ask: string) => ({
  project,
  topic: "t",
  problem: "p",
  impact: "i",
  actionsTaken: "a",
  ask,
});

const submitted = (userId: string, userName: string, r: ReportData | null): RecapMember => ({
  userId,
  userName,
  report: r,
});

const ROSTER = [
  { id: "u1", name: "Amy" },
  { id: "u2", name: "Bob" },
  { id: "u3", name: "Cai" },
  { id: "u4", name: "Dee" },
];

describe("deriveRecap: who submitted", () => {
  it("measures the submission rate against the whole team, not against the people who submitted", () => {
    const recap = deriveRecap({
      roster: ROSTER,
      submitted: [submitted("u1", "Amy", report("on-track")), submitted("u2", "Bob", report("on-track"))],
    });
    expect(recap.rosterSize).toBe(4);
    expect(recap.submittedCount).toBe(2);
    expect(recap.submissionRate).toBe(50);
  });

  it("names the members who have not submitted, in alphabetical order", () => {
    const recap = deriveRecap({ roster: ROSTER, submitted: [submitted("u3", "Cai", report("on-track"))] });
    expect(recap.notSubmitted).toEqual(["Amy", "Bob", "Dee"]);
  });

  it("counts a member whose report file could not be read as submitted, and lists them separately", () => {
    const recap = deriveRecap({
      roster: ROSTER,
      submitted: [submitted("u1", "Amy", report("on-track")), submitted("u2", "Bob", null)],
    });
    expect(recap.submittedCount).toBe(2);
    expect(recap.unreadable).toEqual(["Bob"]);
    expect(recap.notSubmitted).toEqual(["Cai", "Dee"]);
    expect(recap.members.map((m) => m.userName)).toEqual(["Amy"]);
  });

  it("counts someone who submitted but is no longer on the roster, so the rate never passes 100", () => {
    const recap = deriveRecap({
      roster: [{ id: "u1", name: "Amy" }],
      submitted: [submitted("u1", "Amy", report("on-track")), submitted("u9", "Zed", report("on-track"))],
    });
    expect(recap.rosterSize).toBe(2);
    expect(recap.submissionRate).toBe(100);
    expect(recap.notSubmitted).toEqual([]);
  });

  it("handles an empty team without dividing by zero", () => {
    const recap = deriveRecap({ roster: [], submitted: [] });
    expect(recap.submissionRate).toBe(0);
    expect(recap.rosterSize).toBe(0);
    expect(recap.needsAttention).toBe(false);
  });
});

describe("deriveRecap: health", () => {
  it("counts each health state among the reports that could be read", () => {
    const recap = deriveRecap({
      roster: ROSTER,
      submitted: [
        submitted("u1", "Amy", report("on-track")),
        submitted("u2", "Bob", report("at-risk")),
        submitted("u3", "Cai", report("off-track")),
        submitted("u4", "Dee", report("off-track")),
      ],
    });
    expect(recap.healthCounts).toEqual({ "on-track": 1, "at-risk": 1, "off-track": 2 });
    expect(recap.offTrack).toEqual(["Cai", "Dee"]);
  });

  it("orders members worst health first, then by name", () => {
    const recap = deriveRecap({
      roster: ROSTER,
      submitted: [
        submitted("u1", "Amy", report("on-track")),
        submitted("u2", "Bob", report("off-track")),
        submitted("u3", "Cai", report("at-risk")),
        submitted("u4", "Dee", report("off-track")),
      ],
    });
    expect(recap.members.map((m) => m.userName)).toEqual(["Bob", "Dee", "Cai", "Amy"]);
  });

  it("summarises each member's escalations, incidents and first priority", () => {
    const recap = deriveRecap({
      roster: ROSTER,
      submitted: [
        submitted(
          "u1",
          "Amy",
          report("at-risk", {
            escalations: [escalation("Cards", "Vendor call"), escalation("Ledger", "More staff")],
            productionHealth: [
              { project: "p", topic: "t", problem: "p", impact: "i", rootCause: "r", nextAction: "n" },
            ],
            lookAhead: { priority1: "Ship fix", priority2: "Plan" },
          }),
        ),
      ],
    });
    expect(recap.members[0]).toMatchObject({
      userId: "u1",
      userName: "Amy",
      health: "at-risk",
      escalationCount: 2,
      incidentCount: 1,
      priority: "Ship fix",
    });
  });
});

describe("deriveRecap: escalations and attention", () => {
  it("lists every escalation with who raised it, in member order", () => {
    const recap = deriveRecap({
      roster: ROSTER,
      submitted: [
        submitted("u1", "Amy", report("on-track", { escalations: [escalation("Cards", "Vendor call")] })),
        submitted("u2", "Bob", report("off-track", { escalations: [escalation("Ledger", "More staff")] })),
      ],
    });
    expect(recap.escalations.map((e) => [e.userName, e.project, e.ask])).toEqual([
      ["Bob", "Ledger", "More staff"],
      ["Amy", "Cards", "Vendor call"],
    ]);
    expect(recap.escalations[0].userId).toBe("u2");
  });

  it.each([
    ["an off-track member", [submitted("u1", "Amy", report("off-track"))], ROSTER.slice(0, 1)],
    ["a member who has not submitted", [], ROSTER.slice(0, 1)],
    ["an unreadable report", [submitted("u1", "Amy", null)], ROSTER.slice(0, 1)],
    [
      "an escalation",
      [submitted("u1", "Amy", report("on-track", { escalations: [escalation("Cards", "Help")] }))],
      ROSTER.slice(0, 1),
    ],
  ])("needs attention for %s", (_label, sub, roster) => {
    expect(deriveRecap({ roster, submitted: sub }).needsAttention).toBe(true);
  });

  it("needs no attention when everyone submitted on track with no escalations", () => {
    const recap = deriveRecap({
      roster: ROSTER.slice(0, 2),
      submitted: [submitted("u1", "Amy", report("on-track")), submitted("u2", "Bob", report("at-risk"))],
    });
    expect(recap.needsAttention).toBe(false);
  });

  it("does not change the arrays it is given", () => {
    const roster = [...ROSTER];
    const subs = [submitted("u2", "Bob", report("on-track")), submitted("u1", "Amy", report("off-track"))];
    deriveRecap({ roster, submitted: subs });
    expect(roster.map((m) => m.name)).toEqual(ROSTER.map((m) => m.name));
    expect(subs.map((m) => m.userName)).toEqual(["Bob", "Amy"]);
  });
});
