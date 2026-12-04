import { describe, it, expect } from "vitest";
import { project, resolveSwipe, MIN_TRAVEL_PX, SWIPE_DISTANCE_PX } from "../swipe";

describe("project", () => {
  it("estimates how much further a release would coast", () => {
    expect(project(1000)).toBeCloseTo(199, 0);
    expect(project(-1000)).toBeCloseTo(-199, 0);
    expect(project(0)).toBe(0);
  });
});

describe("resolveSwipe", () => {
  it("commits a long drag, however slow", () => {
    expect(resolveSwipe(-SWIPE_DISTANCE_PX, 0)).toBe(1);
    expect(resolveSwipe(SWIPE_DISTANCE_PX, 0)).toBe(-1);
  });

  it("springs back when it would not coast far enough", () => {
    expect(resolveSwipe(-40, -100)).toBe(0);
    expect(resolveSwipe(40, 100)).toBe(0);
  });

  it("commits a short flick that would coast past the line", () => {
    expect(resolveSwipe(-20, -500)).toBe(1);
    expect(resolveSwipe(20, 500)).toBe(-1);
  });

  it("ignores a flick back against the drag: the finger changed its mind", () => {
    expect(resolveSwipe(-200, 500)).toBe(0);
    expect(resolveSwipe(200, -500)).toBe(0);
  });

  it("is not reversed by the jitter of a finger lifting", () => {
    expect(resolveSwipe(-200, 40)).toBe(1);
  });

  it("does nothing for a tap, even a jittery fast one", () => {
    expect(resolveSwipe(0, 0)).toBe(0);
    expect(resolveSwipe(-(MIN_TRAVEL_PX - 1), -2000)).toBe(0);
  });
});
