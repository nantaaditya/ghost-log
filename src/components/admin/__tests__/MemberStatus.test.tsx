// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

import MemberStatus from "../MemberStatus";

describe("MemberStatus", () => {
  it.each([
    ["active", "Active"],
    ["pending", "Invite pending"],
    ["inactive", "Inactive"],
  ])("says '%s' in words as '%s'", (status, words) => {
    render(<MemberStatus status={status} />);
    expect(screen.getByText(words)).toBeVisible();
  });

  it("treats a status it does not know as inactive instead of failing", () => {
    render(<MemberStatus status="suspended" />);
    expect(screen.getByText("Inactive")).toBeVisible();
  });

  it("accepts extra classes", () => {
    render(<MemberStatus status="active" className="shrink-0" />);
    expect(screen.getByText("Active")).toHaveClass("shrink-0");
  });
});
