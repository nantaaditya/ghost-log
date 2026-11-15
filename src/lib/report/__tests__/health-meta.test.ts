import { describe, it, expect } from "vitest";
import { HEALTH_PILL_LABELS, healthRank, sortWorstFirst } from "../health-meta";
import type { HealthIndicator } from "@/types/report";

const ALL: HealthIndicator[] = ["on-track", "at-risk", "off-track"];

describe("HEALTH_PILL_LABELS", () => {
  it("has a plain-text label for every health state, with no emoji", () => {
    for (const state of ALL) {
      expect(HEALTH_PILL_LABELS[state]).toMatch(/^[A-Za-z ]+$/);
    }
    expect(HEALTH_PILL_LABELS["off-track"]).toBe("Off track");
  });
});

describe("healthRank", () => {
  it("ranks off track before at risk before on track", () => {
    expect(healthRank("off-track")).toBeLessThan(healthRank("at-risk"));
    expect(healthRank("at-risk")).toBeLessThan(healthRank("on-track"));
  });
});

describe("sortWorstFirst", () => {
  const rows = [
    { name: "Zed", health: "on-track" as const },
    { name: "Amy", health: "off-track" as const },
    { name: "Bob", health: "at-risk" as const },
    { name: "Cai", health: "off-track" as const },
  ];

  it("orders by health, then by name", () => {
    expect(sortWorstFirst(rows, (r) => r.health, (r) => r.name).map((r) => r.name)).toEqual([
      "Amy",
      "Cai",
      "Bob",
      "Zed",
    ]);
  });

  it("does not change the array it is given", () => {
    const before = rows.map((r) => r.name);
    sortWorstFirst(rows, (r) => r.health, (r) => r.name);
    expect(rows.map((r) => r.name)).toEqual(before);
  });
});
