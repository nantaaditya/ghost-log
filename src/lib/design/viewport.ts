import type { Viewport } from "next";

/** The page background of each theme, as the status bar needs it (hex of --background in globals.css). */
export const THEME_COLORS = { light: "#e9eef5", dark: "#0b1220" } as const;

export const viewport: Viewport = {
  themeColor: THEME_COLORS.light,
  width: "device-width",
  initialScale: 1,
  // Without this every env(safe-area-inset-*) is zero.
  viewportFit: "cover",
  // Android shrinks the page for the keyboard, so the sticky submit bar stays visible.
  interactiveWidget: "resizes-content",
};
