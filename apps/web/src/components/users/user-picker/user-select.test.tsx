import { act, render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { lastProps } from "../../../test/props";
import { useUserSearch } from "./use-user-search";
import { UserPicker } from "./user-picker";
import { UserSelect } from "./user-select";

vi.mock("./user-picker", () => ({ UserPicker: vi.fn(() => null) }));
vi.mock("./use-user-search", () => ({ useUserSearch: vi.fn() }));

const ada = { id: "u1", name: "Ada Lovelace", email: "ada@example.com" };
const alan = { id: "u2", name: "Alan Turing", email: "alan@example.com" };

describe("UserSelect", () => {
  it("searches the users endpoint by default, starting with an empty query", () => {
    vi.mocked(useUserSearch).mockReturnValue({ status: "idle", users: [] });

    render(<UserSelect label="Owner" />);

    expect(useUserSearch).toHaveBeenLastCalledWith("/api/users", "", {
      minQueryLength: undefined,
      debounceMs: undefined,
      enabled: false,
      limit: 10,
    });
  });

  it("searches what is typed in the picker, at the endpoint and with the options it is given", () => {
    vi.mocked(useUserSearch).mockReturnValue({ status: "idle", users: [] });
    render(<UserSelect label="Owner" endpoint="/api/people" minQueryLength={3} debounceMs={0} />);

    act(() => lastProps(UserPicker).onQueryChange("ala"));

    expect(useUserSearch).toHaveBeenLastCalledWith("/api/people", "ala", {
      minQueryLength: 3,
      debounceMs: 0,
      enabled: false,
      limit: 10,
    });
  });

  it("enables the search only while the picker has focus", () => {
    vi.mocked(useUserSearch).mockReturnValue({ status: "idle", users: [] });
    render(<UserSelect label="Owner" />);

    act(() => lastProps(UserPicker).onFocus?.());
    expect(vi.mocked(useUserSearch).mock.lastCall?.[2]).toMatchObject({ enabled: true });

    act(() => lastProps(UserPicker).onBlur?.());
    expect(vi.mocked(useUserSearch).mock.lastCall?.[2]).toMatchObject({ enabled: false });
  });

  it("asks for extra users to make up for the excluded ones, and shows ten", () => {
    const users = Array.from({ length: 12 }, (_, i) => ({ ...ada, id: `u${i}` }));
    vi.mocked(useUserSearch).mockReturnValue({ status: "success", users });

    render(<UserSelect label="Owner" excludeIds={["u0"]} />);

    expect(vi.mocked(useUserSearch).mock.lastCall?.[2]).toMatchObject({ limit: 11 });
    expect(lastProps(UserPicker).users).toEqual(users.slice(1, 11));
  });

  it("passes the search results, label and name to the picker", () => {
    vi.mocked(useUserSearch).mockReturnValue({ status: "success", users: [alan] });

    render(<UserSelect label="Owner" name="ownerId" />);

    expect(lastProps(UserPicker)).toMatchObject({
      label: "Owner",
      name: "ownerId",
      status: "success",
      users: [alan],
      selected: null,
    });
  });

  it("emits only the chosen user's ID, and shows them as selected", () => {
    vi.mocked(useUserSearch).mockReturnValue({ status: "success", users: [alan] });
    const onChange = vi.fn();
    render(<UserSelect label="Owner" onChange={onChange} />);

    act(() => lastProps(UserPicker).onChange(alan));

    expect(onChange).toHaveBeenCalledWith("u2");
    expect(lastProps(UserPicker).selected).toEqual(alan);
  });

  it("starts with the initial user, and emits null when they are cleared", () => {
    vi.mocked(useUserSearch).mockReturnValue({ status: "idle", users: [] });
    const initialUser = { id: "u1", name: "Ada Lovelace" };
    const onChange = vi.fn();
    render(
      <UserSelect
        label="Owner"
        value={initialUser.id}
        initialUser={initialUser}
        onChange={onChange}
      />,
    );
    expect(lastProps(UserPicker).selected).toEqual(initialUser);

    act(() => lastProps(UserPicker).onChange(null));

    expect(onChange).toHaveBeenCalledExactlyOnceWith(null);
    expect(lastProps(UserPicker).selected).toBeNull();
  });

  it("emits null when the selection is cleared", () => {
    vi.mocked(useUserSearch).mockReturnValue({ status: "success", users: [alan] });
    const onChange = vi.fn();
    render(<UserSelect label="Owner" onChange={onChange} />);

    act(() => lastProps(UserPicker).onChange(null));

    expect(onChange).toHaveBeenCalledWith(null);
  });

  it("clears the selection when the form resets value to null", () => {
    vi.mocked(useUserSearch).mockReturnValue({ status: "success", users: [alan] });
    const { rerender } = render(<UserSelect label="Owner" value={undefined} />);
    act(() => lastProps(UserPicker).onChange(alan));

    rerender(<UserSelect label="Owner" value={null} />);

    expect(lastProps(UserPicker).selected).toBeNull();
  });

  it("leaves the excluded users out of the picker", () => {
    vi.mocked(useUserSearch).mockReturnValue({ status: "success", users: [ada, alan] });

    render(<UserSelect label="Owner" excludeIds={["u1"]} />);

    expect(lastProps(UserPicker).users).toEqual([alan]);
  });
});
