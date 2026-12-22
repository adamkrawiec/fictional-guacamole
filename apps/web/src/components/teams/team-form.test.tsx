import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import type { TeamDto } from "../../api/team-dto";
import { lastProps } from "../../test/props";
import { UserSelect } from "../users/user-picker/user-select";
import { TeamForm } from "./team-form";

vi.mock("../users/user-picker/user-select", () => ({ UserSelect: vi.fn(() => null) }));
vi.mock("../alert/error-alert", () => ({
  ErrorAlert: ({ children }: { children: ReactNode }) => (
    <div data-testid="error-alert">{children}</div>
  ),
}));

const platform = { name: "Platform", manager: { id: "u1", name: "Ada" } };

function setup({
  saving = false,
  error = null as string | null,
  initialTeam = undefined as Pick<TeamDto, "name" | "manager"> | undefined,
} = {}) {
  const onSubmit = vi.fn();
  render(<TeamForm initialTeam={initialTeam} saving={saving} error={error} onSubmit={onSubmit} />);
  return { onSubmit, user: userEvent.setup() };
}

const nameInput = () => screen.getByTestId("team-form-name-input");
const submit = () => screen.getByTestId("team-form-submit");

describe("TeamForm", () => {
  it("starts empty, with no manager picked and no error", () => {
    setup();

    expect(nameInput()).toHaveValue("");
    expect(lastProps(UserSelect)).toMatchObject({ label: "Manager", name: "manager", value: null });
    expect(screen.queryByTestId("error-alert")).not.toBeInTheDocument();
  });

  it("starts filled with the initial team", () => {
    setup({ initialTeam: platform });

    expect(nameInput()).toHaveValue("Platform");
    expect(lastProps(UserSelect)).toMatchObject({ value: "u1", initialUser: platform.manager });
  });

  it("emits the initial team's values when nothing was changed", async () => {
    const { onSubmit, user } = setup({ initialTeam: platform });

    await user.click(submit());

    expect(onSubmit).toHaveBeenCalledExactlyOnceWith({ name: "Platform", managerId: "u1" });
  });

  it("emits no manager when the initial one was cleared", async () => {
    const { onSubmit, user } = setup({ initialTeam: platform });
    act(() => lastProps(UserSelect).onChange?.(null));

    await user.click(submit());

    expect(onSubmit).toHaveBeenCalledExactlyOnceWith({ name: "Platform", managerId: null });
  });

  it("requires a name of at most 100 characters", () => {
    setup();

    expect(nameInput()).toBeRequired();
    expect(nameInput()).toHaveAttribute("maxlength", "100");
  });

  it("emits the name and the picked manager", async () => {
    const { onSubmit, user } = setup();
    act(() => lastProps(UserSelect).onChange?.("u2"));

    await user.type(nameInput(), "Platform");
    await user.click(submit());

    expect(onSubmit).toHaveBeenCalledExactlyOnceWith({ name: "Platform", managerId: "u2" });
  });

  it("emits no manager when none was picked", async () => {
    const { onSubmit, user } = setup();

    await user.type(nameInput(), "Platform");
    await user.click(submit());

    expect(onSubmit).toHaveBeenCalledExactlyOnceWith({ name: "Platform", managerId: null });
  });

  it.each([
    ["an empty name", "{Tab}"],
    ["a name of only spaces", "   "],
  ])("doesn't emit anything for %s", async (_what, typed) => {
    const { onSubmit, user } = setup();

    await user.type(nameInput(), typed);
    await user.click(submit());

    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("disables the button while saving", () => {
    setup({ saving: true });

    expect(submit()).toBeDisabled();
    expect(submit()).toHaveTextContent("Saving…");
  });

  it("shows the error it is given", () => {
    setup({ error: "A team with this name already exists" });

    expect(screen.getByTestId("error-alert")).toHaveTextContent(
      "A team with this name already exists",
    );
  });
});
