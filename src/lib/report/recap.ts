import type { HealthIndicator, ReportData } from "@/types/report";
import { sortWorstFirst } from "./health-meta";

/** A person the week is measured against: every active member of the team. */
export interface RosterMember {
  id: string;
  name: string;
}

/** Someone who submitted for the week. `report` is null when their file could not be read. */
export interface RecapMember {
  userId: string;
  userName: string;
  report: ReportData | null;
}

export interface RecapRow {
  userId: string;
  userName: string;
  health: HealthIndicator;
  escalationCount: number;
  incidentCount: number;
  /** The first look-ahead priority, blank when there is none. */
  priority: string;
}

export interface RecapEscalation {
  userId: string;
  userName: string;
  project: string;
  topic: string;
  ask: string;
}

export interface Recap {
  rosterSize: number;
  submittedCount: number;
  /** Whole percent of the roster that submitted. */
  submissionRate: number;
  healthCounts: Record<HealthIndicator, number>;
  /** Readable reports, worst health first, then by name. */
  members: RecapRow[];
  offTrack: string[];
  /** On the roster, no submission at all. */
  notSubmitted: string[];
  /** Submitted, but the report file could not be read. */
  unreadable: string[];
  escalations: RecapEscalation[];
  needsAttention: boolean;
}

interface DeriveInput {
  roster: readonly RosterMember[];
  submitted: readonly RecapMember[];
}

const byName = (a: string, b: string) => a.localeCompare(b);

/**
 * Everything the recap screens show, worked out once. The week is measured against the whole team:
 * a member who never submitted is in the count, and a report that exists but cannot be read is not
 * confused with one that was never sent.
 */
export function deriveRecap({ roster, submitted }: DeriveInput): Recap {
  // Someone who submitted but is no longer on the roster still counts, so the rate cannot pass 100.
  const names = new Map<string, string>(roster.map((member) => [member.id, member.name]));
  for (const member of submitted) {
    if (!names.has(member.userId)) names.set(member.userId, member.userName);
  }

  const submittedIds = new Set(submitted.map((member) => member.userId));
  const readable = submitted.filter(
    (member): member is RecapMember & { report: ReportData } => member.report !== null,
  );
  const ordered = sortWorstFirst(
    readable,
    (member) => member.report.healthIndicator,
    (member) => member.userName,
  );

  const members: RecapRow[] = ordered.map(({ userId, userName, report }) => ({
    userId,
    userName,
    health: report.healthIndicator,
    escalationCount: report.escalations.length,
    incidentCount: report.productionHealth.length,
    priority: report.lookAhead.priority1.trim(),
  }));

  const healthCounts: Record<HealthIndicator, number> = { "on-track": 0, "at-risk": 0, "off-track": 0 };
  for (const row of members) healthCounts[row.health] += 1;

  const escalations: RecapEscalation[] = ordered.flatMap(({ userId, userName, report }) =>
    report.escalations.map(({ project, topic, ask }) => ({ userId, userName, project, topic, ask })),
  );

  const offTrack = members.filter((row) => row.health === "off-track").map((row) => row.userName);
  const notSubmitted = [...names]
    .filter(([id]) => !submittedIds.has(id))
    .map(([, name]) => name)
    .sort(byName);
  const unreadable = submitted
    .filter((member) => member.report === null)
    .map((member) => member.userName)
    .sort(byName);

  const rosterSize = names.size;
  const submittedCount = submittedIds.size;

  return {
    rosterSize,
    submittedCount,
    submissionRate: rosterSize > 0 ? Math.round((submittedCount / rosterSize) * 100) : 0,
    healthCounts,
    members,
    offTrack,
    notSubmitted,
    unreadable,
    escalations,
    needsAttention:
      offTrack.length > 0 || notSubmitted.length > 0 || unreadable.length > 0 || escalations.length > 0,
  };
}
