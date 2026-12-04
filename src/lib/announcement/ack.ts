/**
 * "Got it", remembered per browser. A cookie rather than localStorage, so the server already knows what to
 * spotlight and nothing flashes in and out after load.
 */
export const ACK_COOKIE = "ack-announcements";
/** The cookie travels with every request, so it only keeps the most recent ids. */
export const MAX_REMEMBERED = 50;
export const SPOTLIGHT_LIMIT = 3;

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;
const ID = /^[A-Za-z0-9-]+$/;

export function parseAck(value: string | undefined): string[] {
  return (value ?? "").split(".").filter((id) => ID.test(id)).slice(-MAX_REMEMBERED);
}

export function addAck(ids: readonly string[], id: string): string[] {
  return [...ids.filter((existing) => existing !== id), id].slice(-MAX_REMEMBERED);
}

export function ackCookie(ids: readonly string[]): string {
  return `${ACK_COOKIE}=${ids.join(".")}; Path=/; Max-Age=${ONE_YEAR_SECONDS}; SameSite=Lax`;
}

export function splitByAck<T extends { id: string }>(items: readonly T[], acknowledged: readonly string[]) {
  const fresh = items.filter((item) => !acknowledged.includes(item.id)).slice(0, SPOTLIGHT_LIMIT);
  return { fresh, earlier: items.filter((item) => !fresh.includes(item)) };
}
