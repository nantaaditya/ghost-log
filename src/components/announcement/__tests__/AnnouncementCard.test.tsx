// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

import AnnouncementCard from "../AnnouncementCard";

const BASE = { title: "Office closed Friday", body: "Please **plan** around it." };

describe("AnnouncementCard", () => {
  it("shows the title, a label saying what it is, and the body as formatted text", () => {
    render(<AnnouncementCard announcement={BASE} />);
    expect(screen.getByRole("heading", { name: "Office closed Friday" })).toBeVisible();
    expect(screen.getByText("Announcement")).toBeVisible();
    expect(screen.getByText("plan").tagName).toBe("STRONG");
  });

  it("shows the publish date as a machine-readable time", () => {
    const { container } = render(
      <AnnouncementCard announcement={{ ...BASE, publishedAt: new Date("2026-10-20T12:00:00Z") }} />,
    );
    const time = container.querySelector("time");
    expect(time).toHaveAttribute("datetime", "2026-10-20T12:00:00.000Z");
    expect(time).toHaveTextContent("October 20, 2026");
  });

  it("shows the image with its alt text, falling back to the title", () => {
    const { rerender } = render(
      <AnnouncementCard announcement={{ ...BASE, imageData: "data:image/webp;base64,AAAA", imageAlt: "A sign" }} />,
    );
    expect(screen.getByRole("img", { name: "A sign" })).toBeVisible();
    rerender(<AnnouncementCard announcement={{ ...BASE, imageData: "data:image/webp;base64,AAAA" }} />);
    expect(screen.getByRole("img", { name: "Office closed Friday" })).toBeVisible();
  });

  it("says plainly when the title or body is still empty (the editor's live preview)", () => {
    render(<AnnouncementCard announcement={{ title: "", body: "" }} />);
    expect(screen.getByText("Untitled announcement")).toBeVisible();
    expect(screen.getByText("Nothing written yet.")).toBeVisible();
  });

  it("renders the slots it is given", () => {
    render(<AnnouncementCard announcement={BASE} counter={<span>1 of 3</span>} footer={<p>footer here</p>} />);
    expect(screen.getByText("1 of 3")).toBeVisible();
    expect(screen.getByText("footer here")).toBeVisible();
  });

  it("uses no faded text, so the date and placeholders stay readable", () => {
    const { container } = render(
      <AnnouncementCard announcement={{ title: "", body: "", publishedAt: new Date("2026-10-20T12:00:00Z") }} />,
    );
    expect(container.innerHTML).not.toMatch(/text-muted-foreground\/\d+/);
  });
});

describe("AnnouncementCard: what an admin can put in the body", () => {
  it("keeps underline, which the editor's toolbar produces", () => {
    render(<AnnouncementCard announcement={{ ...BASE, body: "<u>underlined</u>" }} />);
    expect(screen.getByText("underlined").tagName).toBe("U");
  });

  it("strips scripts and event handlers instead of running them", () => {
    const { container } = render(
      <AnnouncementCard
        announcement={{ ...BASE, body: '<script>window.__pwned = 1</script><img src="x" onerror="window.__pwned = 2">ok' }}
      />,
    );
    expect(container.querySelector("script")).toBeNull();
    expect(container.querySelector("[onerror]")).toBeNull();
    expect((window as unknown as { __pwned?: number }).__pwned).toBeUndefined();
  });
});
