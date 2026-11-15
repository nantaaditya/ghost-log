// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";

import CommunicationGuide from "../CommunicationGuide";
import { SECTION_META } from "@/lib/report/section-meta";

describe("CommunicationGuide", () => {
  it("is a disclosure that starts closed, so it does not compete with the main action", () => {
    const { container } = render(<CommunicationGuide />);
    const details = container.querySelector("details");
    expect(details).not.toBeNull();
    expect(details).not.toHaveAttribute("open");
    expect(screen.getByText(/writing guide/i)).toBeVisible();
  });

  it("opens to show every section of the report", async () => {
    const user = userEvent.setup();
    render(<CommunicationGuide />);
    await user.click(screen.getByText(/writing guide/i));
    for (const meta of Object.values(SECTION_META)) {
      expect(screen.getByText(meta.title)).toBeVisible();
    }
  });

  it("tells the reader to use the button the dashboard actually has", async () => {
    const user = userEvent.setup();
    render(<CommunicationGuide />);
    await user.click(screen.getByText(/writing guide/i));
    expect(screen.getByText(/write report/i)).toBeVisible();
    expect(screen.queryByText(/new report/i)).not.toBeInTheDocument();
  });

  it("uses no emoji and no faded text, so everything stays readable", () => {
    const { container } = render(<CommunicationGuide />);
    expect(container.textContent).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(container.innerHTML).not.toMatch(/text-muted-foreground\/\d+/);
  });
});
