// @vitest-environment jsdom
import { describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";

// The real editor is a heavy browser-only rich-text component loaded with next/dynamic.
vi.mock("next/dynamic", () => ({
  default: () =>
    function FakeEditor({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
      return <textarea aria-label="Body editor" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />;
    },
}));

import AnnouncementForm, { type AnnouncementFormValues } from "../AnnouncementForm";

/**
 * The announcement form: what it submits and validates (written against the form before its redesign and
 * unchanged by it), and the redesigned image-mode control.
 */

const WITH_IMAGE: Partial<AnnouncementFormValues> = {
  title: "Office closed",
  body: "See you Monday",
  imageData: "data:image/webp;base64,AAAA",
  imageAlt: "A sign",
  imageDisplayMode: "contain",
};

function setup(props: Partial<React.ComponentProps<typeof AnnouncementForm>> = {}) {
  const onSubmit = vi.fn();
  const onChange = vi.fn();
  const user = userEvent.setup({ applyAccept: false });
  const view = render(<AnnouncementForm submitting={false} onSubmit={onSubmit} onChange={onChange} {...props} />);
  return { onSubmit, onChange, user, ...view };
}

describe("AnnouncementForm: submitting", () => {
  it("submits what was typed, with the defaults for everything else", async () => {
    const { onSubmit, user } = setup();
    await user.type(screen.getByLabelText(/^title/i), "Office closed");
    await user.type(screen.getByLabelText("Body editor"), "See you Monday");
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(onSubmit).toHaveBeenCalledWith({
      title: "Office closed",
      body: "See you Monday",
      imageData: "",
      imageAlt: "",
      imageDisplayMode: "contain",
      expiresAt: "",
      status: "draft",
    });
  });

  it("refuses an empty body and says so", async () => {
    const { onSubmit, user } = setup();
    await user.type(screen.getByLabelText(/^title/i), "Office closed");
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText("Body is required")).toBeVisible();
  });

  it("refuses a body of only spaces", async () => {
    const { onSubmit, user } = setup();
    await user.type(screen.getByLabelText(/^title/i), "Office closed");
    await user.type(screen.getByLabelText("Body editor"), "   ");
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("starts from the values it is given and can publish", async () => {
    const { onSubmit, user } = setup({ initialValues: { ...WITH_IMAGE, status: "draft" }, submitLabel: "Save changes" });
    expect(screen.getByLabelText(/^title/i)).toHaveValue("Office closed");
    await user.selectOptions(screen.getByLabelText(/^status/i), "published");
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    expect(onSubmit.mock.calls[0][0]).toMatchObject({ status: "published", title: "Office closed" });
  });

  it("reports every change so the live preview can follow", async () => {
    const { onChange, user } = setup();
    await user.type(screen.getByLabelText(/^title/i), "Hi");
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ title: "Hi" }));
  });

  it("is disabled-looking while submitting", () => {
    setup({ submitting: true });
    expect(screen.getByRole("button", { name: /saving/i })).toBeDisabled();
  });
});

describe("AnnouncementForm: the image", () => {
  it("asks for an alt description only once there is an image", () => {
    const { unmount } = setup();
    expect(screen.queryByLabelText(/alt text/i)).not.toBeInTheDocument();
    unmount();
    setup({ initialValues: WITH_IMAGE });
    expect(screen.getByLabelText(/alt text/i)).toHaveValue("A sign");
  });

  it("removes the image and its description", async () => {
    const { onSubmit, user } = setup({ initialValues: WITH_IMAGE });
    await user.click(screen.getByRole("button", { name: /remove image/i }));
    expect(screen.queryByLabelText(/alt text/i)).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(onSubmit.mock.calls[0][0]).toMatchObject({ imageData: "", imageAlt: "" });
  });

  it("rejects a file that is not an image type we accept", async () => {
    const { user } = setup();
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    await user.upload(input, new File(["x"], "notes.txt", { type: "text/plain" }));
    expect(screen.getByText("Only JPEG, PNG, WebP, or GIF allowed")).toBeVisible();
  });
});

describe("AnnouncementForm: how the image is shown", () => {
  it("is a two-option control, with the current mode selected", () => {
    setup({ initialValues: WITH_IMAGE });
    const group = screen.getByRole("radiogroup", { name: /image display/i });
    expect(within(group).getByRole("radio", { name: "Show full image" })).toBeChecked();
    expect(within(group).getByRole("radio", { name: "Crop to fill" })).not.toBeChecked();
  });

  it("changes with one tap and submits the new mode", async () => {
    const { onSubmit, user } = setup({ initialValues: WITH_IMAGE });
    await user.click(screen.getByRole("radio", { name: "Crop to fill" }));
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(onSubmit.mock.calls[0][0]).toMatchObject({ imageDisplayMode: "cover" });
  });
});

describe("AnnouncementForm: fields on a phone", () => {
  it("uses 16px text so iOS does not zoom the page", () => {
    setup({ initialValues: WITH_IMAGE });
    for (const label of [/^title/i, /alt text/i, /expires at/i]) {
      expect(screen.getByLabelText(label).className).toContain("text-base");
    }
    expect(screen.getByLabelText(/^status/i).className).toContain("text-base");
  });
});
