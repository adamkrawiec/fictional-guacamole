import { act, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { useNavigate } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "../../api/client";
import { createTeam } from "../../api/teams";
import { useSession } from "../../auth/session";
import { lastProps } from "../../test/props";
import { NewTeam } from "./new-team";
import { TeamForm } from "./team-form";

vi.mock("react-router", () => ({ useNavigate: vi.fn() }));
vi.mock("../../api/teams", () => ({ createTeam: vi.fn() }));
vi.mock("../../auth/session", () => ({ useSession: vi.fn() }));
vi.mock("../alert/error-alert", () => ({
  ErrorAlert: ({ children }: { children: ReactNode }) => (
    <div data-testid="error-alert">{children}</div>
  ),
}));
vi.mock("./team-form", () => ({ TeamForm: vi.fn(() => null) }));

const navigate = vi.fn();
const user = { id: "u1", name: "Ada", email: "ada@example.com" };
const values = { name: "Platform", managerId: "u1" };

const submit = () =>
  act(async () => {
    lastProps(TeamForm).onSubmit(values);
  });

beforeEach(() => {
  vi.mocked(useNavigate).mockReturnValue(navigate);
  vi.mocked(useSession).mockReturnValue({
    user,
    availableActions: { teamsNewPath: "/teams/new" },
  });
});

describe("NewTeam", () => {
  it("starts with a form that is neither saving nor failed", () => {
    render(<NewTeam />);

    expect(lastProps(TeamForm)).toMatchObject({ saving: false, error: null });
  });

  it("shows a message instead of the form to a user who can't add teams", () => {
    vi.mocked(useSession).mockReturnValue({ user, availableActions: {} });

    render(<NewTeam />);

    expect(screen.getByTestId("error-alert")).toHaveTextContent("You can't add a team");
    expect(TeamForm).not.toHaveBeenCalled();
  });

  it("creates the team and goes to the teams page", async () => {
    vi.mocked(createTeam).mockResolvedValue({
      id: 1,
      name: "Platform",
      manager: { id: "u1", name: "Ada" },
      url: "/teams/1",
    });
    render(<NewTeam />);

    await submit();

    expect(createTeam).toHaveBeenCalledExactlyOnceWith(values);
    expect(navigate).toHaveBeenCalledExactlyOnceWith("/teams");
  });

  it("marks the form as saving until the API answers", async () => {
    vi.mocked(createTeam).mockReturnValue(new Promise(() => {}));
    render(<NewTeam />);

    await submit();

    expect(lastProps(TeamForm)).toMatchObject({ saving: true, error: null });
    expect(navigate).not.toHaveBeenCalled();
  });

  it.each([
    [new ApiError(401, "Unauthorized"), "Sign in to add a team"],
    [new ApiError(403, "Forbidden"), "You don't have access to teams"],
    [
      new ApiError(409, "A team with this name already exists"),
      "A team with this name already exists",
    ],
    [new ApiError(500), "Saving failed (500)"],
    [new TypeError("Failed to fetch"), "Could not reach the server. Please try again."],
  ])(
    "passes an error to the form and stays on the page when saving fails (%s)",
    async (error, message) => {
      vi.mocked(createTeam).mockRejectedValue(error);
      render(<NewTeam />);

      await submit();

      expect(lastProps(TeamForm)).toMatchObject({ saving: false, error: message });
      expect(navigate).not.toHaveBeenCalled();
    },
  );
});
