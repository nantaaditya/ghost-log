// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

const sonnerProps = vi.fn();
vi.mock("sonner", () => ({ Toaster: (props: Record<string, unknown>) => (sonnerProps(props), null) }));
let resolvedTheme = "light";
vi.mock("next-themes", () => ({ useTheme: () => ({ theme: resolvedTheme, resolvedTheme }) }));

import { Toaster } from "@/components/ui/sonner";
import { PageShell } from "@/components/layout/PageShell";
import { viewport, THEME_COLORS } from "@/lib/design/viewport";
import ThemeColorSync from "@/components/theme/ThemeColorSync";
import MotionProvider from "../MotionProvider";

describe("phone foundations", () => {
  it("draws under the home indicator, so safe-area insets are real numbers", () => {
    expect(viewport.viewportFit).toBe("cover");
  });

  it("shrinks the page for the on-screen keyboard, so the submit bar stays above it", () => {
    expect(viewport.interactiveWidget).toBe("resizes-content");
  });

  it("never blocks pinch zoom", () => {
    expect(viewport.maximumScale).toBeUndefined();
    expect(viewport.userScalable).toBeUndefined();
  });

  it("keeps content clear of a notch in landscape", () => {
    render(<PageShell>hello</PageShell>);
    expect(screen.getByRole("main").className).toContain("safe-area-inset-left");
    expect(screen.getByRole("main").className).toContain("safe-area-inset-right");
  });

  it("shows toasts at the top, where they cannot cover the submit bar, below the status bar", () => {
    render(<Toaster />);
    const props = sonnerProps.mock.calls.at(-1)![0];
    expect(props.position).toBe("top-center");
    expect(JSON.stringify(props.mobileOffset)).toContain("safe-area-inset-top");
  });

  it("renders its children", () => {
    render(<MotionProvider>inside</MotionProvider>);
    expect(screen.getByText("inside")).toBeInTheDocument();
  });
});

describe("the translucent bar material", () => {
  it("leaves vendor prefixes to the compiler, which drops the standard property if one is hand-written", () => {
    const css = readFileSync(resolve(__dirname, "../../../app/globals.css"), "utf8");
    const rules = css.split("\n").filter((line) => line.includes(".material"));
    expect(rules.join("\n")).toContain("backdrop-filter: blur(");
    expect(rules.join("\n")).not.toContain("-webkit-backdrop-filter");
  });
});

const source = (path: string) => readFileSync(resolve(__dirname, "../../..", path), "utf8");

describe("feeling native", () => {
  const css = source("app/globals.css");

  it("fires taps at once and does not inflate text in landscape", () => {
    expect(css).toContain("touch-action: manipulation");
    expect(css).toContain("text-size-adjust: 100%");
  });

  it("does not select a control's label on long-press, but never locks the whole page", () => {
    expect(css).toMatch(/button,[^{]*\{[^}]*user-select: none/);
    expect(css).not.toMatch(/(body|html)[^{]*\{[^}]*user-select: none/);
  });

  it("keeps every field at 16px on touch screens, so iOS never zooms in", () => {
    expect(css).toMatch(/@media \(pointer: coarse\) \{\s*input, textarea, select \{ font-size: 16px/);
  });

  it("goes solid for people who ask for more contrast", () => {
    expect(css).toContain("prefers-contrast: more");
  });

  it("sizes against the visible screen, not the largest one", () => {
    for (const path of ["app/signin/page.tsx", "components/announcement/AnnouncementComments.tsx"]) {
      expect(source(path)).not.toMatch(/min-h-screen|\dvh\]/);
    }
  });

  it("colours the status bar like the page, following the in-app theme", () => {
    expect(viewport.themeColor).toBe(THEME_COLORS.light);
    resolvedTheme = "dark";
    render(<ThemeColorSync />);
    expect(document.querySelector('meta[name="theme-color"]')).toHaveAttribute("content", THEME_COLORS.dark);
    resolvedTheme = "light";
  });
});
