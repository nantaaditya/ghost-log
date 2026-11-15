import { describe, it, expect } from "vitest";
import { contrastRatio, parseOklch, compositeOver } from "../contrast";

describe("parseOklch", () => {
  it("reads lightness, chroma, hue and an optional percentage alpha", () => {
    expect(parseOklch("oklch(0.45 0.22 265)")).toEqual({ l: 0.45, c: 0.22, h: 265, alpha: 1 });
    expect(parseOklch("oklch(1 0 0 / 8%)")).toEqual({ l: 1, c: 0, h: 0, alpha: 0.08 });
  });

  it("rejects anything that is not an oklch() colour", () => {
    expect(() => parseOklch("#ffffff")).toThrow(/oklch/i);
  });
});

describe("contrastRatio", () => {
  it("is 21 between black and white", () => {
    expect(contrastRatio(parseOklch("oklch(0 0 0)"), parseOklch("oklch(1 0 0)"))).toBeCloseTo(21, 1);
  });

  it("is 1 for the same colour and does not depend on argument order", () => {
    const grey = parseOklch("oklch(0.5 0 0)");
    const white = parseOklch("oklch(1 0 0)");
    expect(contrastRatio(grey, grey)).toBeCloseTo(1, 5);
    expect(contrastRatio(grey, white)).toBeCloseTo(contrastRatio(white, grey), 5);
  });

  it("matches a hand-computed value for mid grey on white (relative luminance 0.125)", () => {
    // oklch L 0.5 -> linear 0.5^3 = 0.125; (1 + 0.05) / (0.125 + 0.05) = 6.0
    expect(contrastRatio(parseOklch("oklch(0.5 0 0)"), parseOklch("oklch(1 0 0)"))).toBeCloseTo(6.0, 1);
  });
});

describe("compositeOver", () => {
  it("returns the foreground unchanged when it is opaque", () => {
    const fg = parseOklch("oklch(0.4 0.1 200)");
    expect(compositeOver(fg, parseOklch("oklch(1 0 0)"))).toEqual(fg);
  });

  it("blends a translucent colour toward the surface behind it", () => {
    const black = parseOklch("oklch(0 0 0 / 50%)");
    const white = parseOklch("oklch(1 0 0)");
    const blended = compositeOver(black, white);
    expect(blended.alpha).toBe(1);
    expect(blended.l).toBeGreaterThan(0.3);
    expect(blended.l).toBeLessThan(0.9);
  });
});
