import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { lastProps } from "../../../test/props";
import { UserAvatar } from "../user-avatar";
import { type PickerUser, UserPicker, type UserSearchStatus } from "./user-picker";

vi.mock("../user-avatar", () => ({ UserAvatar: vi.fn(() => null) }));

const ada: PickerUser = { id: "u1", name: "Ada Lovelace", email: "ada@example.com" };
const alan: PickerUser = { id: "u2", name: "Alan Turing", email: "alan@example.com" };

function renderPicker(
  props: Partial<{
    status: UserSearchStatus;
    users: PickerUser[];
    selected: PickerUser | null;
    name: string;
    onQueryChange: (query: string) => void;
    onChange: (user: PickerUser | null) => void;
    onFocus: () => void;
  }> = {},
) {
  return render(
    <UserPicker
      label="Owner"
      name={props.name}
      selected={props.selected ?? null}
      users={props.users ?? []}
      status={props.status ?? "idle"}
      onQueryChange={props.onQueryChange ?? (() => {})}
      onChange={props.onChange ?? (() => {})}
      onFocus={props.onFocus}
    />,
  );
}

describe("UserPicker", () => {
  it("reports what is typed, without calling the API", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const onQueryChange = vi.fn();
    renderPicker({ onQueryChange });

    await userEvent.type(screen.getByLabelText("Owner"), "ad");

    expect(onQueryChange).toHaveBeenLastCalledWith("ad");
    expect(fetchMock).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it("lists users with name and email, and emits the clicked one", async () => {
    const onChange = vi.fn();
    renderPicker({ status: "success", users: [ada, alan], onChange });

    await userEvent.type(screen.getByLabelText("Owner"), "a");
    const option = await screen.findByRole("option", { name: /Alan Turing/ });
    expect(option).toHaveTextContent("alan@example.com");
    await userEvent.click(option);

    expect(onChange).toHaveBeenCalledWith(alan);
  });

  it("opens the list on focus, without typing", async () => {
    const onFocus = vi.fn();
    renderPicker({ status: "success", users: [ada], onFocus });

    await userEvent.tab();

    expect(await screen.findByRole("option")).toBeInTheDocument();
    expect(onFocus).toHaveBeenCalled();
  });

  it("gives each user row their avatar", async () => {
    const avatarUrl = "https://example.com/alan.png";
    renderPicker({ status: "success", users: [{ ...alan, avatarUrl }] });

    await userEvent.click(screen.getByLabelText("Owner"));
    await screen.findByRole("option");

    expect(lastProps(UserAvatar)).toEqual({ userId: "u2", avatarUrl });
  });

  const pickerWithNext = (
    status: UserSearchStatus,
    users: PickerUser[],
    onChange: (user: PickerUser | null) => void,
  ) => (
    <>
      <UserPicker
        label="Owner"
        selected={ada}
        users={users}
        status={status}
        onQueryChange={() => {}}
        onChange={onChange}
      />
      <button type="button" data-testid="next" />
    </>
  );

  it("keeps the value when tabbing past a list that loaded after opening", async () => {
    const onChange = vi.fn();
    const { rerender } = render(pickerWithNext("loading", [], onChange));
    await userEvent.tab();
    rerender(pickerWithNext("success", [alan], onChange));

    expect(screen.getByRole("listbox")).toHaveAttribute("tabindex", "-1");
    await userEvent.tab();

    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByTestId("next")).toHaveFocus();
  });

  it("selects the highlighted user on Tab once a name is typed", async () => {
    const onChange = vi.fn();
    const { rerender } = render(pickerWithNext("loading", [], onChange));
    await userEvent.type(screen.getByLabelText("Owner"), "x", {
      initialSelectionStart: 0,
      initialSelectionEnd: 99,
    });
    rerender(pickerWithNext("success", [alan], onChange));

    await userEvent.tab();

    expect(onChange).toHaveBeenCalledWith(alan);
  });

  it("selects with the keyboard only", async () => {
    const onChange = vi.fn();
    renderPicker({ status: "success", users: [ada, alan], onChange });

    await userEvent.type(screen.getByLabelText("Owner"), "a");
    await screen.findByRole("option", { name: /Ada Lovelace/ });
    await userEvent.keyboard("{ArrowDown}{ArrowDown}{Enter}");

    expect(onChange).toHaveBeenCalledWith(alan);
  });

  it("leaves the rest of the page usable while the list is open", async () => {
    render(
      <>
        <UserPicker
          label="Owner"
          selected={null}
          users={[ada, alan]}
          status="success"
          onQueryChange={() => {}}
          onChange={() => {}}
        />
        <button type="button" data-testid="outside" />
      </>,
    );

    await userEvent.type(screen.getByLabelText("Owner"), "a");
    await screen.findByRole("option", { name: /Ada Lovelace/ });

    expect(screen.getByTestId("outside")).not.toHaveAttribute("aria-hidden");
  });

  it("shows the selected user's name and puts their ID in the hidden form field", () => {
    const { container } = renderPicker({ selected: ada, users: [], name: "ownerId" });

    expect(screen.getByLabelText("Owner")).toHaveValue("Ada Lovelace");
    expect(container.querySelector('input[type="hidden"][name="ownerId"]')).toHaveValue("u1");
  });

  it.each([
    ["loading", [], "Searching…"],
    ["success", [], "No users match"],
    ["error", [], "Could not load users"],
  ] as const)("shows the %s state", async (status, users, text) => {
    renderPicker({ status, users: [...users] });

    await userEvent.type(screen.getByLabelText("Owner"), "a");

    expect(await screen.findByText(text)).toBeInTheDocument();
    expect(screen.queryByRole("option")).not.toBeInTheDocument();
  });
});
