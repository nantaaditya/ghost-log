import type { HealthIndicator } from "@/types/report";

/**
 * Plain-text labels for showing health on screen. Not the Markdown labels in `HEALTH_LABELS`
 * (those carry emoji and are written into the stored report, so they must not change).
 */
export const HEALTH_PILL_LABELS: Record<HealthIndicator, string> = {
  "on-track": "On track",
  "at-risk": "At risk",
  "off-track": "Off track",
};

const RANK: Record<HealthIndicator, number> = { "off-track": 0, "at-risk": 1, "on-track": 2 };

/** Lower is worse: off track 0, at risk 1, on track 2. */
export function healthRank(health: HealthIndicator): number {
  return RANK[health];
}

/** A copy of `items`, worst health first, ties broken by name. */
export function sortWorstFirst<T>(
  items: readonly T[],
  getHealth: (item: T) => HealthIndicator,
  getName: (item: T) => string,
): T[] {
  return [...items].sort((a, b) => {
    const byHealth = healthRank(getHealth(a)) - healthRank(getHealth(b));
    return byHealth !== 0 ? byHealth : getName(a).localeCompare(getName(b));
  });
}
