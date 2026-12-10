import { act, render } from "@testing-library/react";
import { useRevalidator } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { useSession } from "../../auth/session";
import { UserForm } from "../../components/users/user-form";
import { UsersList } from "../../components/users/users-list";
import { lastProps } from "../../test/props";
import { UsersPage } from "./UsersPage";

const mounts = vi.hoisted(() => ({ usersList: 0 }));

vi.mock("../../auth/session", () => ({ useSession: vi.fn() }));
vi.mock("react-router", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react-router")>()),
  useRevalidator: vi.fn(),
}));
vi.mock("../../components/users/user-form", () => ({ UserForm: vi.fn(() => null) }));
vi.mock("../../components/users/users-list", async () => {
  const { useEffect } = await import("react");
  return {
    UsersList: vi.fn(() => {
      useEffect(() => {
        mounts.usersList++;
      }, []);
      return null;
    }),
  };
});

const session = {
  user: { id: "u1", name: "Ada", email: "ada@example.com", role: "admin" },
  availableActions: {},
} as unknown as ReturnType<typeof useSession>;

function setup(signedIn: boolean) {
  const revalidate = vi.fn();
  vi.mocked(useRevalidator).mockReturnValue({ revalidate, state: "idle" });
  vi.mocked(useSession).mockReturnValue(signedIn ? session : null);
  mounts.usersList = 0;
  render(<UsersPage />);
  return { revalidate };
}

describe("UsersPage", () => {
  it("shows the users list", () => {
    setup(false);

    expect(UsersList).toHaveBeenCalled();
  });

  it("shows the add form, creating users with POST, when signed in", () => {
    setup(true);

    expect(lastProps(UserForm)).toMatchObject({ endpoint: "/api/users", method: "POST" });
  });

  it("doesn't show the form when signed out", () => {
    setup(false);

    expect(UserForm).not.toHaveBeenCalled();
  });

  it("reloads the list and the session after a save", () => {
    const { revalidate } = setup(true);
    expect(mounts.usersList).toBe(1);

    act(() => lastProps(UserForm).onSaved?.({ id: "u2", name: "Grace", email: "g@example.com" }));

    expect(mounts.usersList).toBe(2);
    expect(revalidate).toHaveBeenCalled();
  });
});
