import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { useUser } from "../../components/users/use-user";
import { UserForm } from "../../components/users/user-form";
import { UserLoadStatus } from "../../components/users/user-load-status";
import { lastProps } from "../../test/props";
import { UserEditPage } from "./UserEditPage";

vi.mock("../../components/users/use-user", () => ({ useUser: vi.fn() }));
vi.mock("../../components/users/user-form", () => ({ UserForm: vi.fn(() => null) }));
vi.mock("../../components/users/user-load-status", () => ({
  UserLoadStatus: vi.fn(() => null),
}));

const ada = { id: "u1", name: "Ada", email: "ada@example.com", showPath: "/users/u1" };

function renderAt(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/users/:id/edit" element={<UserEditPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("UserEditPage", () => {
  it("loads the user from the id in the URL", () => {
    vi.mocked(useUser).mockReturnValue({ status: "loading" });

    renderAt("/users/u1/edit");

    expect(useUser).toHaveBeenCalledWith("u1");
  });

  it("leaves loading and errors to UserLoadStatus, with no form", () => {
    const state = { status: "error" as const, error: "User not found" };
    vi.mocked(useUser).mockReturnValue(state);

    renderAt("/users/u1/edit");

    expect(lastProps(UserLoadStatus)).toEqual({ state });
    expect(UserForm).not.toHaveBeenCalled();
  });

  it("shows the form filled with the user, saving with PATCH to the user's API path", () => {
    vi.mocked(useUser).mockReturnValue({ status: "success", user: ada });

    renderAt("/users/u1/edit");

    expect(lastProps(UserForm)).toEqual({
      endpoint: "/api/users/u1",
      method: "PATCH",
      initialValues: { name: "Ada", email: "ada@example.com" },
    });
  });

  it("links back to the profile through showPath", () => {
    vi.mocked(useUser).mockReturnValue({ status: "success", user: ada });

    renderAt("/users/u1/edit");

    expect(screen.getByTestId("user-edit-back-link")).toHaveAttribute("href", "/users/u1");
  });

  it("shows neither the form nor the link without showPath", () => {
    vi.mocked(useUser).mockReturnValue({
      status: "success",
      user: { ...ada, showPath: undefined },
    });

    renderAt("/users/u1/edit");

    expect(UserForm).not.toHaveBeenCalled();
    expect(screen.queryByTestId("user-edit-back-link")).not.toBeInTheDocument();
  });
});
