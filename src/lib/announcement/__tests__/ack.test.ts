import { describe, it, expect } from "vitest";
import { ACK_COOKIE, MAX_REMEMBERED, SPOTLIGHT_LIMIT, ackCookie, addAck, parseAck, splitByAck } from "../ack";

const items = ["a1", "a2", "a3", "a4", "a5"].map((id) => ({ id }));
const ids = (list: { id: string }[]) => list.map((i) => i.id);

describe("the remembered 'Got it' list", () => {
  it("is empty without a cookie", () => {
    expect(parseAck(undefined)).toEqual([]);
    expect(parseAck("")).toEqual([]);
  });

  it("drops anything that is not an id, since a cookie can be edited", () => {
    expect(parseAck("a1.<script>.b;2.a2")).toEqual(["a1", "a2"]);
  });

  it("adds once, keeping only the newest so the cookie stays small", () => {
    expect(addAck(["a1", "a2"], "a1")).toEqual(["a2", "a1"]);
    const many = Array.from({ length: MAX_REMEMBERED }, (_, i) => `x${i}`);
    const next = addAck(many, "new");
    expect(next).toHaveLength(MAX_REMEMBERED);
    expect(next.at(-1)).toBe("new");
  });

  it("round-trips through a long-lived same-site cookie", () => {
    const cookie = ackCookie(["a1", "a2"]);
    expect(cookie).toMatch(new RegExp(`^${ACK_COOKIE}=a1\\.a2;`));
    expect(cookie).toContain("SameSite=Lax");
    expect(cookie).toContain("Max-Age=31536000");
    expect(parseAck("a1.a2")).toEqual(["a1", "a2"]);
  });
});

describe("splitByAck", () => {
  it("spotlights the newest few not yet acknowledged, and keeps the rest in order", () => {
    const { fresh, earlier } = splitByAck(items, ["a2"]);
    expect(SPOTLIGHT_LIMIT).toBe(3);
    expect(ids(fresh)).toEqual(["a1", "a3", "a4"]);
    expect(ids(earlier)).toEqual(["a2", "a5"]);
  });
});
