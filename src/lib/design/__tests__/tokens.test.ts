import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it, expect } from "vitest";
import { compositeOver, contrastRatio, parseOklch, type Oklch } from "../contrast";

const CSS = readFileSync(resolve(__dirname, "../../../app/globals.css"), "utf8");

const TEXT_MIN = 4.5;
const UI_MIN = 3;
const VIOLET_HUES = { from: 275, to: 335 };
const MIN_CHROMA_FOR_HUE = 0.04;
/** Opacity the base `:focus-visible` rule applies to --ring (`outline-ring/60` is 0.6; bare `outline-ring` is 1). */
function focusRingOpacity(): number {
  const rule = /:focus-visible\s*\{[^}]*?outline-ring(?:\/(\d+))?/.exec(CSS);
  if (!rule) throw new Error("No :focus-visible outline-ring rule in globals.css");
  return rule[1] ? Number(rule[1]) / 100 : 1;
}

function blockOf(selector: RegExp): Record<string, string> {
  const match = selector.exec(CSS);
  if (!match) throw new Error(`No block for ${selector}`);
  const tokens: Record<string, string> = {};
  for (const [, name, value] of match[1].matchAll(/--([\w-]+):\s*([^;]+);/g)) tokens[name] = value.trim();
  return tokens;
}

const THEMES = {
  light: blockOf(/(?:^|\n):root\s*\{([^}]*)\}/),
  dark: blockOf(/\n\.dark\s*\{([^}]*)\}/),
} as const;

type Theme = keyof typeof THEMES;

function colour(theme: Theme, name: string): Oklch {
  const value = THEMES[theme][name];
  if (!value) throw new Error(`--${name} is not defined for ${theme}`);
  return parseOklch(value);
}

/** The colour a token appears as once it has been laid over the page background. */
function onPage(theme: Theme, name: string): Oklch {
  return compositeOver(colour(theme, name), colour(theme, "background"));
}

const TEXT_PAIRS: ReadonlyArray<readonly [string, string]> = [
  ["foreground", "background"],
  ["card-foreground", "card"],
  ["muted-foreground", "background"],
  ["muted-foreground", "muted"],
  ["muted-foreground", "card"],
  ["primary-foreground", "primary"],
  ["secondary-foreground", "secondary"],
  ["primary", "background"],
  ["primary", "card"],
  ["destructive", "background"],
  ["destructive", "card"],
  ["accent-ink", "background"],
  ["accent-ink", "card"],
  ["accent-foreground", "accent"],
  ["destructive-foreground", "destructive"],
  ["spot-foreground", "spot-from"],
  ["spot-foreground", "spot-to"],
  ["hero-foreground", "hero-from"],
  ["hero-foreground", "hero-to"],
];

describe.each(["light", "dark"] as const)("design tokens (%s)", (theme) => {
  it.each(TEXT_PAIRS)("%s text on %s meets 4.5:1", (foreground, surface) => {
    const ratio = contrastRatio(onPage(theme, foreground), onPage(theme, surface));
    expect(ratio, `${foreground} on ${surface} is ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(TEXT_MIN);
  });

  it("keeps the keyboard focus ring visible against the page (3:1)", () => {
    const ring = colour(theme, "ring");
    const effective = compositeOver({ ...ring, alpha: ring.alpha * focusRingOpacity() }, colour(theme, "background"));
    const ratio = contrastRatio(effective, colour(theme, "background"));
    expect(ratio, `focus ring is ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(UI_MIN);
  });

  it("uses no violet in any colour token", () => {
    const violet = Object.entries(THEMES[theme]).filter(([, value]) => {
      if (!value.startsWith("oklch(")) return false;
      const { h, c } = parseOklch(value);
      return c >= MIN_CHROMA_FOR_HUE && h >= VIOLET_HUES.from && h <= VIOLET_HUES.to;
    });
    expect(violet.map(([name]) => name)).toEqual([]);
  });
});
