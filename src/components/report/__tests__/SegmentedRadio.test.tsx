// @vitest-environment jsdom
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";

import SegmentedRadio from "../SegmentedRadio";

const OPTIONS = [
  { value: "a", label: "Alpha" },
  { value: "b", label: "Bravo" },
  { value: "c", label: "Charlie" },
] as const;

describe("SegmentedRadio", () => {
  it("is one named radio group with one radio per option", () => {
    render(<SegmentedRadio legend="Pick one" value="a" onChange={() => {}} options={OPTIONS} />);
    const group = screen.getByRole("radiogroup", { name: "Pick one" });
    expect(group).toBeVisible();
    expect(screen.getAllByRole("radio")).toHaveLength(3);
  });

  it("marks only the current value as selected", () => {
    render(<SegmentedRadio legend="Pick one" value="b" onChange={() => {}} options={OPTIONS} />);
    expect(screen.getByRole("radio", { name: "Bravo" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "Alpha" })).not.toBeChecked();
    expect(screen.getByRole("radio", { name: "Charlie" })).not.toBeChecked();
  });

  it("reports the value that was chosen", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<SegmentedRadio legend="Pick one" value="a" onChange={onChange} options={OPTIONS} />);
    await user.click(screen.getByRole("radio", { name: "Charlie" }));
    expect(onChange).toHaveBeenCalledWith("c");
  });

  it("lets options render their own content while keeping the text as the accessible name", () => {
    render(
      <SegmentedRadio
        legend="Pick one"
        value="a"
        onChange={() => {}}
        options={[{ value: "a", label: "Alpha", content: <span data-testid="icon">★ Alpha</span> }]}
      />,
    );
    expect(screen.getByTestId("icon")).toBeVisible();
    expect(screen.getByRole("radio", { name: /alpha/i })).toBeChecked();
  });

  it("gives separate groups separate names, so two on one page do not share a selection", () => {
    render(
      <>
        <SegmentedRadio legend="First" value="a" onChange={() => {}} options={OPTIONS} />
        <SegmentedRadio legend="Second" value="b" onChange={() => {}} options={OPTIONS} />
      </>,
    );
    const names = screen.getAllByRole("radio").map((r) => r.getAttribute("name"));
    expect(new Set(names).size).toBe(2);
  });
});
