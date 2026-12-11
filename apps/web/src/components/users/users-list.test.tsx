import { act, render, screen, waitFor, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { ApiError } from "../../api/client";
import type { UserDto } from "../../api/user-dto";
import { listUsers } from "../../api/users";
import avatarPlaceholder from "../../assets/avatar-placeholder.jpg";
import { lastProps } from "../../test/props";
import { DeleteUserButton } from "./delete-user-button";
import { EditUserLink } from "./edit-user-link";
import { UsersFilter } from "./users-filter";
import { UsersList } from "./users-list";

vi.mock("../../api/users", () => ({ listUsers: vi.fn() }));
vi.mock("./users-filter", () => ({ UsersFilter: vi.fn(() => null) }));
vi.mock("./delete-user-button", () => ({ DeleteUserButton: vi.fn(() => null) }));
vi.mock("./edit-user-link", () => ({ EditUserLink: vi.fn(() => null) }));
vi.mock("../alert/error-alert", () => ({
  ErrorAlert: vi.fn(({ children }: { children: ReactNode }) => (
    <div data-testid="error-alert">{children}</div>
  )),
}));

const ada: UserDto = { id: "u1", name: "Ada", email: "ada@example.com" };
const alan: UserDto = {
  id: "u2",
  name: "Alan",
  email: "alan@example.com",
  showPath: "/users/u2",
  editPath: "/users/u2/edit",
  deletePath: "/api/users/u2",
};

async function renderList() {
  render(
    <MemoryRouter>
      <UsersList />
    </MemoryRouter>,
  );
  await waitFor(() => expect(screen.queryByTestId("users-list-loading")).not.toBeInTheDocument());
}

const rows = () => screen.queryAllByTestId("users-list-row");
const rowOf = (name: string) => {
  const row = rows().find((r) => within(r).getByTestId("users-list-name").textContent === name);
  if (!row) throw new Error(`No row for ${name}`);
  return row;
};
const deleteButtonFor = (user: UserDto) =>
  [...vi.mocked(DeleteUserButton).mock.calls]
    .reverse()
    .find(([props]) => props.endpoint === user.deletePath)?.[0];

describe("UsersList", () => {
  describe("loading", () => {
    it("shows the loading state, then a row per user with name and email", async () => {
      vi.mocked(listUsers).mockResolvedValue([ada, alan]);

      render(
        <MemoryRouter>
          <UsersList />
        </MemoryRouter>,
      );

      expect(screen.getByTestId("users-list-loading")).toBeInTheDocument();
      await waitFor(() => expect(rows()).toHaveLength(2));
      expect(within(rowOf("Ada")).getByTestId("users-list-email")).toHaveTextContent(
        "ada@example.com",
      );
      expect(listUsers).toHaveBeenCalledWith({ name: "" }, expect.any(AbortSignal));
    });

    it("shows the avatar placeholder, without alt text, in every row", async () => {
      vi.mocked(listUsers).mockResolvedValue([ada, alan]);

      await renderList();

      const avatars = screen.getAllByTestId("users-list-avatar");
      expect(avatars).toHaveLength(2);
      for (const avatar of avatars) {
        expect(avatar).toHaveAttribute("src", avatarPlaceholder);
        expect(avatar).toHaveAttribute("alt", "");
      }
    });

    it.each([
      [new ApiError(401), "Could not load users: Sign in to see the list of users"],
      [new ApiError(500), "Could not load users: API responded with 500"],
      [new TypeError("Failed to fetch"), "Could not load users: Failed to fetch"],
    ])("shows an error when loading fails (%s)", async (error, message) => {
      vi.mocked(listUsers).mockRejectedValue(error);

      await renderList();

      expect(screen.getByTestId("error-alert")).toHaveTextContent(message);
    });

    it("says when there are no users", async () => {
      vi.mocked(listUsers).mockResolvedValue([]);

      await renderList();

      expect(screen.getByTestId("users-list-empty")).toHaveTextContent("No users yet.");
    });
  });

  describe("names", () => {
    it("links a name to the showPath the API sends", async () => {
      vi.mocked(listUsers).mockResolvedValue([alan]);

      await renderList();

      expect(within(rowOf("Alan")).getByTestId("users-list-name-link")).toHaveAttribute(
        "href",
        "/users/u2",
      );
    });

    it("shows the name as plain text without showPath, and (no name) for an empty name", async () => {
      vi.mocked(listUsers).mockResolvedValue([ada, { ...ada, id: "u3", name: "" }]);

      await renderList();

      expect(within(rowOf("Ada")).queryByTestId("users-list-name-link")).not.toBeInTheDocument();
      expect(rowOf("(no name)")).toBeInTheDocument();
    });
  });

  describe("actions", () => {
    it("shows an edit link only for users the API sends editPath for", async () => {
      vi.mocked(listUsers).mockResolvedValue([ada, alan]);

      await renderList();

      expect(EditUserLink).toHaveBeenCalledTimes(1);
      expect(lastProps(EditUserLink)).toEqual({ to: "/users/u2/edit", userLabel: "Alan" });
    });

    it("shows a delete button only for users the API sends deletePath for", async () => {
      vi.mocked(listUsers).mockResolvedValue([ada, alan]);

      await renderList();

      expect(DeleteUserButton).toHaveBeenCalledTimes(1);
      expect(deleteButtonFor(alan)).toMatchObject({ endpoint: "/api/users/u2", userLabel: "Alan" });
    });

    it("labels the actions with the email when there's no name", async () => {
      vi.mocked(listUsers).mockResolvedValue([{ ...alan, name: "" }]);

      await renderList();

      expect(lastProps(EditUserLink).userLabel).toBe("alan@example.com");
      expect(lastProps(DeleteUserButton).userLabel).toBe("alan@example.com");
    });

    it("removes the row of a deleted user, without loading the list again", async () => {
      vi.mocked(listUsers).mockResolvedValue([ada, alan]);
      await renderList();

      act(() => deleteButtonFor(alan)?.onDeleted());

      expect(rows()).toHaveLength(1);
      expect(rowOf("Ada")).toBeInTheDocument();
      expect(listUsers).toHaveBeenCalledTimes(1);
    });

    it("keeps the row and shows the error when deleting fails", async () => {
      vi.mocked(listUsers).mockResolvedValue([ada, alan]);
      await renderList();

      act(() => deleteButtonFor(alan)?.onError("You can't delete your own account"));

      expect(screen.getByTestId("error-alert")).toHaveTextContent(
        "You can't delete your own account",
      );
      expect(rows()).toHaveLength(2);
    });

    it("clears the delete error after a successful delete", async () => {
      vi.mocked(listUsers).mockResolvedValue([ada, alan]);
      await renderList();
      act(() => deleteButtonFor(alan)?.onError("Nope"));

      act(() => deleteButtonFor(alan)?.onDeleted());

      expect(screen.queryByTestId("error-alert")).not.toBeInTheDocument();
    });
  });

  describe("name filter", () => {
    it("tells the filter when the list is loading", async () => {
      vi.mocked(listUsers).mockResolvedValue([ada]);
      render(
        <MemoryRouter>
          <UsersList />
        </MemoryRouter>,
      );

      expect(lastProps(UsersFilter).searching).toBe(true);
      await waitFor(() => expect(lastProps(UsersFilter).searching).toBe(false));
    });

    it("loads the users matching the submitted name", async () => {
      vi.mocked(listUsers).mockResolvedValue([ada]);
      await renderList();

      act(() => lastProps(UsersFilter).onSubmit("gra"));

      expect(screen.getByTestId("users-list-loading")).toBeInTheDocument();
      await waitFor(() =>
        expect(listUsers).toHaveBeenLastCalledWith({ name: "gra" }, expect.any(AbortSignal)),
      );
    });

    it("says when nobody matches", async () => {
      vi.mocked(listUsers).mockResolvedValue([]);
      await renderList();

      act(() => lastProps(UsersFilter).onSubmit("zed"));

      await waitFor(() =>
        expect(screen.getByTestId("users-list-empty")).toHaveTextContent('No users match "zed".'),
      );
    });

    it("searches again when the same name is submitted twice", async () => {
      vi.mocked(listUsers).mockResolvedValue([ada]);
      await renderList();

      act(() => lastProps(UsersFilter).onSubmit("ada"));
      await waitFor(() => expect(listUsers).toHaveBeenCalledTimes(2));
      act(() => lastProps(UsersFilter).onSubmit("ada"));

      await waitFor(() => expect(listUsers).toHaveBeenCalledTimes(3));
    });
  });
});
