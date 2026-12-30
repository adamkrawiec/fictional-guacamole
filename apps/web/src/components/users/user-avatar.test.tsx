import { fireEvent, render, screen } from "@testing-library/react";
import Avatar from "boring-avatars";
import { describe, expect, it, vi } from "vitest";
import { lastProps } from "../../test/props";
import { UserAvatar } from "./user-avatar";

vi.mock("boring-avatars", () => ({
  default: vi.fn(({ name, variant, ...props }: Record<string, unknown>) => <svg {...props} />),
}));

describe("UserAvatar", () => {
  it.each([undefined, null])("draws a placeholder from the user id when avatarUrl is %s", (url) => {
    render(<UserAvatar userId="u1" avatarUrl={url} />);

    expect(lastProps(Avatar)).toMatchObject({
      name: "u1",
      variant: "beam",
      size: 32,
      "aria-hidden": "true",
    });
    expect(screen.queryByTestId("user-avatar-image")).not.toBeInTheDocument();
  });

  it("shows the picture, decorative, when avatarUrl is given", () => {
    render(<UserAvatar userId="u1" avatarUrl="/avatars/a.webp" />);

    const image = screen.getByTestId("user-avatar-image");
    expect(image).toHaveAttribute("src", "/avatars/a.webp");
    expect(image).toHaveAttribute("alt", "");
  });

  it("falls back to the placeholder when the picture fails to load", () => {
    render(<UserAvatar userId="u1" avatarUrl="/avatars/a.webp" />);

    fireEvent.error(screen.getByTestId("user-avatar-image"));

    expect(screen.getByTestId("user-avatar-placeholder")).toBeInTheDocument();
    expect(screen.queryByTestId("user-avatar-image")).not.toBeInTheDocument();
  });

  it("tries a new avatarUrl again after a failed one", () => {
    const { rerender } = render(<UserAvatar userId="u1" avatarUrl="/avatars/a.webp" />);
    fireEvent.error(screen.getByTestId("user-avatar-image"));

    rerender(<UserAvatar userId="u1" avatarUrl="/avatars/b.webp" />);

    expect(screen.getByTestId("user-avatar-image")).toHaveAttribute("src", "/avatars/b.webp");
  });

  it("sizes the picture and the placeholder", () => {
    const { rerender } = render(<UserAvatar userId="u1" avatarUrl="/avatars/a.webp" size={64} />);
    expect(screen.getByTestId("user-avatar-image")).toHaveStyle({ width: "64px", height: "64px" });

    rerender(<UserAvatar userId="u1" size={64} />);
    expect(lastProps(Avatar).size).toBe(64);
  });
});
