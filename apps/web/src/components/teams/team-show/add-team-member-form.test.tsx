import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { lastProps } from "../../../test/props";
import { UserSelect } from "../../users/user-picker/user-select";
import { AddTeamMemberForm } from "./add-team-member-form";

vi.mock("../../users/user-picker/user-select", () => ({ UserSelect: vi.fn(() => null) }));
vi.mock("../../alert/error-alert", () => ({
  ErrorAlert: ({ children }: { children: ReactNode }) => (
    <div data-testid="error-alert">{children}</div>
  ),
}));

function setup({
  userId = null as string | null,
  adding = false,
  error = null as string | null,
} = {}) {
  const onChange = vi.fn();
  const onAdd = vi.fn();
  render(
    <AddTeamMemberForm
      userId={userId}
      excludeIds={["u1"]}
      adding={adding}
      error={error}
      onChange={onChange}
      onAdd={onAdd}
    />,
  );
  return { onChange, onAdd, user: userEvent.setup() };
}

const submit = () => screen.getByTestId("add-team-member-submit");

describe("AddTeamMemberForm", () => {
  it("passes the picked user, the excluded members and the change handler to the picker", () => {
    const { onChange } = setup({ userId: "u2" });

    expect(lastProps(UserSelect)).toMatchObject({
      label: "Add member",
      value: "u2",
      excludeIds: ["u1"],
      onChange,
    });
  });

  it("disables the button until a user is picked, with no error shown", () => {
    setup();

    expect(submit()).toBeDisabled();
    expect(screen.queryByTestId("error-alert")).not.toBeInTheDocument();
  });

  it("asks to add the picked user when the button is clicked", async () => {
    const { onAdd, user } = setup({ userId: "u2" });

    await user.click(submit());

    expect(onAdd).toHaveBeenCalledOnce();
  });

  it("disables the button while adding", () => {
    setup({ userId: "u2", adding: true });

    expect(submit()).toBeDisabled();
    expect(submit()).toHaveTextContent("Adding…");
  });

  it("shows the error", () => {
    setup({ userId: "u2", error: "Already a member" });

    expect(screen.getByTestId("error-alert")).toHaveTextContent("Already a member");
  });
});
