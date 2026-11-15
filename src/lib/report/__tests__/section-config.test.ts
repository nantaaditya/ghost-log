import { describe, it, expect } from "vitest";
import { LIST_SECTIONS, LIST_SECTION_KEYS, createEmptyItem, summarizeItem } from "../section-config";
import { SECTION_META } from "../section-meta";

describe("LIST_SECTIONS", () => {
  it("covers the four list sections in report order", () => {
    expect(LIST_SECTION_KEYS).toEqual(["escalations", "productionHealth", "techDebt", "delivery"]);
  });

  it.each(LIST_SECTION_KEYS)("%s takes its number, title and helper from SECTION_META", (key) => {
    expect(LIST_SECTIONS[key].number).toBe(SECTION_META[key].number);
    expect(LIST_SECTIONS[key].title).toBe(SECTION_META[key].title);
    expect(LIST_SECTIONS[key].helper).toBe(SECTION_META[key].helper);
  });

  it.each(LIST_SECTION_KEYS)("%s has an add label that starts with 'Add'", (key) => {
    expect(LIST_SECTIONS[key].addLabel).toMatch(/^Add /);
  });
});

describe("createEmptyItem", () => {
  it.each(LIST_SECTION_KEYS)("%s: has every field the form renders, plus an empty Jira list", (key) => {
    const spec = LIST_SECTIONS[key];
    const item = createEmptyItem(key) as unknown as Record<string, unknown>;
    for (const field of [...spec.headline, ...spec.fields]) {
      expect(item, `missing ${field.name}`).toHaveProperty(field.name);
    }
    expect(item.jiraLinks).toEqual([]);
  });

  it("starts text fields empty and a delivery item as Ongoing", () => {
    expect(createEmptyItem("escalations")).toEqual({
      project: "",
      topic: "",
      problem: "",
      impact: "",
      actionsTaken: "",
      ask: "",
      jiraLinks: [],
    });
    expect(createEmptyItem("delivery").sprintGoalStatus).toBe("Ongoing");
  });

  it("returns a new object, with a new Jira list, every time", () => {
    const first = createEmptyItem("techDebt");
    const second = createEmptyItem("techDebt");
    expect(first).not.toBe(second);
    expect(first.jiraLinks).not.toBe(second.jiraLinks);
  });
});

describe("summarizeItem", () => {
  it("joins the project and the second headline field", () => {
    expect(summarizeItem("escalations", { project: "Cards · Acme", topic: "Settlement delay" })).toBe(
      "Cards · Acme — Settlement delay",
    );
    expect(summarizeItem("techDebt", { project: "Gateway", debtType: "Debt Paid" })).toBe("Gateway — Debt Paid");
    expect(summarizeItem("delivery", { project: "Wallet", sprintGoalStatus: "Missed" })).toBe("Wallet — Missed");
  });

  it("shows whichever half exists, and trims blanks", () => {
    expect(summarizeItem("escalations", { project: "  Cards  ", topic: "" })).toBe("Cards");
    expect(summarizeItem("escalations", { project: "", topic: "Delay" })).toBe("Delay");
  });

  it("falls back to a 'New …' line for an empty item", () => {
    expect(summarizeItem("escalations", { project: "", topic: "" })).toBe("New escalation");
    expect(summarizeItem("productionHealth", {})).toBe("New incident");
  });
});
