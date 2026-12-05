import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { UsersFilter } from "./users-filter";

describe("UsersFilter", () => {
  it("is a name input with a Search button that emits the phrase", async () => {
    const onSubmit = vi.fn();
    render(<UsersFilter searching={false} onSubmit={onSubmit} />);

    await userEvent.type(screen.getByLabelText("Filter by name"), "ada{Enter}");

    expect(screen.getByLabelText("Filter by name")).toHaveAttribute("name", "name");
    expect(onSubmit).toHaveBeenCalledWith("ada");
  });
});
