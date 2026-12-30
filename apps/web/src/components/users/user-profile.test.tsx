import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { lastProps } from "../../test/props";
import { EditUserLink } from "./edit-user-link";
import { useUser } from "./use-user";
import { UserAvatar } from "./user-avatar";
import { UserLoadStatus } from "./user-load-status";
import { UserProfile } from "./user-profile";

vi.mock("./use-user", () => ({ useUser: vi.fn() }));
vi.mock("./edit-user-link", () => ({ EditUserLink: vi.fn(() => null) }));
vi.mock("./user-load-status", () => ({ UserLoadStatus: vi.fn(() => null) }));
vi.mock("./user-avatar", () => ({ UserAvatar: vi.fn(() => null) }));

const ada = { id: "u1", name: "Ada Lovelace", email: "ada@example.com" };

function renderAt(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/users/:id" element={<UserProfile />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("UserProfile", () => {
  it("loads the user from the id in the URL", () => {
    vi.mocked(useUser).mockReturnValue({ status: "loading" });

    renderAt("/users/u1");

    expect(useUser).toHaveBeenCalledWith("u1");
  });

  it.each([{ status: "loading" as const }, { status: "error" as const, error: "User not found" }])(
    "leaves the $status state to UserLoadStatus",
    (state) => {
      vi.mocked(useUser).mockReturnValue(state);

      renderAt("/users/u1");

      expect(lastProps(UserLoadStatus)).toEqual({ state });
      expect(screen.queryByTestId("user-profile-name")).not.toBeInTheDocument();
      expect(UserAvatar).not.toHaveBeenCalled();
    },
  );

  it("shows the name and the email", () => {
    vi.mocked(useUser).mockReturnValue({ status: "success", user: ada });

    renderAt("/users/u1");

    expect(screen.getByTestId("user-profile-name")).toHaveTextContent("Ada Lovelace");
    expect(screen.getByTestId("user-profile-email")).toHaveTextContent("ada@example.com");
    expect(UserLoadStatus).not.toHaveBeenCalled();
  });

  it("shows a large avatar of the user", () => {
    vi.mocked(useUser).mockReturnValue({
      status: "success",
      user: { ...ada, avatarUrl: "/avatars/a.webp" },
    });

    renderAt("/users/u1");

    expect(lastProps(UserAvatar)).toEqual({ userId: "u1", avatarUrl: "/avatars/a.webp", size: 64 });
  });

  it("shows a dash for an empty name", () => {
    vi.mocked(useUser).mockReturnValue({ status: "success", user: { ...ada, name: "" } });

    renderAt("/users/u1");

    expect(screen.getByTestId("user-profile-name")).toHaveTextContent("—");
  });

  it("shows an edit link with text when the API sends editPath", () => {
    vi.mocked(useUser).mockReturnValue({
      status: "success",
      user: { ...ada, editPath: "/users/u1/edit" },
    });

    renderAt("/users/u1");

    expect(lastProps(EditUserLink)).toEqual({
      to: "/users/u1/edit",
      userLabel: "Ada Lovelace",
      withText: true,
    });
  });

  it("labels the edit link with the email when there's no name", () => {
    vi.mocked(useUser).mockReturnValue({
      status: "success",
      user: { ...ada, name: "", editPath: "/users/u1/edit" },
    });

    renderAt("/users/u1");

    expect(lastProps(EditUserLink).userLabel).toBe("ada@example.com");
  });

  it("shows no edit link without editPath", () => {
    vi.mocked(useUser).mockReturnValue({ status: "success", user: ada });

    renderAt("/users/u1");

    expect(EditUserLink).not.toHaveBeenCalled();
  });
});
