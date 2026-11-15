import type {
  DeliveryItem,
  EscalationItem,
  ProductionHealthItem,
  ReportData,
  TechDebtItem,
} from "@/types/report";
import { SECTION_META } from "./section-meta";

export type ListSectionKey = "escalations" | "productionHealth" | "techDebt" | "delivery";

export const LIST_SECTION_KEYS: readonly ListSectionKey[] = [
  "escalations",
  "productionHealth",
  "techDebt",
  "delivery",
];

export type FieldKind = "text" | "textarea" | "status";

export interface FieldSpec {
  /** Key on the item in ReportData, so it is also the form field name. */
  name: string;
  label: string;
  /** Kept as a worked example next to the visible label. */
  placeholder: string;
  kind: FieldKind;
}

export interface ListSectionSpec {
  number: number;
  title: string;
  shortTitle: string;
  helper: string;
  /** Singular noun used in buttons and announcements: "Remove escalation 2". */
  noun: string;
  addLabel: string;
  emptyLabel: string;
  /** The one-line fields at the top of an item. */
  headline: readonly FieldSpec[];
  /** The longer fields under the headline. */
  fields: readonly FieldSpec[];
  /** Which two fields make the collapsed one-line summary. */
  summary: readonly [primary: string, secondary: string];
}

const PROJECT: FieldSpec = { name: "project", label: "Project", placeholder: "Product · Client", kind: "text" };
const TOPIC: FieldSpec = { name: "topic", label: "Topic", placeholder: "Topic", kind: "text" };
const PROBLEM: FieldSpec = { name: "problem", label: "Problem (BLUF)", placeholder: "Problem (BLUF)", kind: "textarea" };
const IMPACT: FieldSpec = { name: "impact", label: "Impact", placeholder: "Impact", kind: "textarea" };

export const LIST_SECTIONS: Record<ListSectionKey, ListSectionSpec> = {
  escalations: {
    number: SECTION_META.escalations.number,
    title: SECTION_META.escalations.title,
    shortTitle: "Escalations",
    helper: SECTION_META.escalations.helper,
    noun: "escalation",
    addLabel: "Add escalation",
    emptyLabel: "No escalations this week.",
    headline: [PROJECT, TOPIC],
    fields: [
      PROBLEM,
      IMPACT,
      { name: "actionsTaken", label: "Actions taken", placeholder: "Actions taken", kind: "textarea" },
      { name: "ask", label: "Ask", placeholder: "Ask (what do you need?)", kind: "text" },
    ],
    summary: ["project", "topic"],
  },
  productionHealth: {
    number: SECTION_META.productionHealth.number,
    title: SECTION_META.productionHealth.title,
    shortTitle: "Production",
    helper: SECTION_META.productionHealth.helper,
    noun: "incident",
    addLabel: "Add incident",
    emptyLabel: "No incidents this week.",
    headline: [PROJECT, TOPIC],
    fields: [
      PROBLEM,
      IMPACT,
      { name: "rootCause", label: "Root cause", placeholder: "Root cause", kind: "textarea" },
      { name: "nextAction", label: "Next action", placeholder: "Next action", kind: "text" },
    ],
    summary: ["project", "topic"],
  },
  techDebt: {
    number: SECTION_META.techDebt.number,
    title: SECTION_META.techDebt.title,
    shortTitle: "Tech debt",
    helper: SECTION_META.techDebt.helper,
    noun: "tech debt item",
    addLabel: "Add tech debt",
    emptyLabel: "No tech debt to report.",
    headline: [
      PROJECT,
      { name: "debtType", label: "Type", placeholder: "Type (e.g. Debt Incurred)", kind: "text" },
    ],
    fields: [
      { name: "description", label: "Description", placeholder: "Description", kind: "textarea" },
      { name: "mitigation", label: "Proposed mitigation", placeholder: "Proposed mitigation", kind: "text" },
    ],
    summary: ["project", "debtType"],
  },
  delivery: {
    number: SECTION_META.delivery.number,
    title: SECTION_META.delivery.title,
    shortTitle: "Delivery",
    helper: SECTION_META.delivery.helper,
    noun: "delivery item",
    addLabel: "Add delivery item",
    emptyLabel: "No delivery items this week.",
    headline: [
      PROJECT,
      { name: "sprintGoalStatus", label: "Sprint goal status", placeholder: "Status", kind: "status" },
    ],
    fields: [
      { name: "progress", label: "Progress", placeholder: "Progress", kind: "textarea" },
      { name: "nextSteps", label: "Next steps", placeholder: "Next steps", kind: "textarea" },
      { name: "risks", label: "Risks (optional)", placeholder: "Risks (optional)", kind: "text" },
    ],
    summary: ["project", "sprintGoalStatus"],
  },
};

const EMPTY_ITEM: { [K in ListSectionKey]: () => ReportData[K][number] } = {
  escalations: (): EscalationItem => ({
    project: "",
    topic: "",
    problem: "",
    impact: "",
    actionsTaken: "",
    ask: "",
    jiraLinks: [],
  }),
  productionHealth: (): ProductionHealthItem => ({
    project: "",
    topic: "",
    problem: "",
    impact: "",
    rootCause: "",
    nextAction: "",
    jiraLinks: [],
  }),
  techDebt: (): TechDebtItem => ({ project: "", debtType: "", description: "", mitigation: "", jiraLinks: [] }),
  delivery: (): DeliveryItem => ({
    project: "",
    sprintGoalStatus: "Ongoing",
    progress: "",
    nextSteps: "",
    risks: "",
    jiraLinks: [],
  }),
};

/** A new blank item for a list section. Always a fresh object, so items never share state. */
export function createEmptyItem<K extends ListSectionKey>(key: K): ReportData[K][number] {
  return EMPTY_ITEM[key]();
}

/** The one line shown for an item when it is collapsed. */
export function summarizeItem(key: ListSectionKey, item: Record<string, unknown>): string {
  const spec = LIST_SECTIONS[key];
  const parts = spec.summary.map((name) => String(item[name] ?? "").trim()).filter(Boolean);
  return parts.length > 0 ? parts.join(" — ") : `New ${spec.noun}`;
}
