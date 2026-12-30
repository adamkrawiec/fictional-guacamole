import { act, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "../../api/client";
import type { TeamDto } from "../../api/team-dto";
import { deleteTeam, listTeams } from "../../api/teams";
import { lastProps } from "../../test/props";
import { Pagination } from "../pagination/pagination";
import { TeamsList } from "./teams-list";
import { TeamsTable } from "./teams-table";

vi.mock("../../api/teams", () => ({ listTeams: vi.fn(), deleteTeam: vi.fn() }));
vi.mock("./teams-table", () => ({ TeamsTable: vi.fn(() => <div data-testid="teams-table" />) }));
vi.mock("../pagination/pagination", () => ({ Pagination: vi.fn(() => null) }));
vi.mock("../alert/error-alert", () => ({
  ErrorAlert: ({ children }: { children: ReactNode }) => (
    <div data-testid="error-alert">{children}</div>
  ),
}));

const platform: TeamDto = {
  id: 1,
  name: "Platform",
  manager: null,
  url: "/teams/1",
  availableActions: {},
};

const pageOf = (teams: TeamDto[], pageCount = 1) => ({
  teams,
  pagination: { page: 1, pageSize: 20, totalCount: teams.length, pageCount },
});

async function renderList() {
  render(<TeamsList />);
  await waitFor(() => expect(screen.queryByTestId("teams-list-loading")).not.toBeInTheDocument());
}

const goToPage = async (page: number) => {
  act(() => lastProps(Pagination).onPageChange(page));
  await waitFor(() => expect(screen.queryByTestId("teams-list-loading")).not.toBeInTheDocument());
};

const clickDelete = () => act(async () => lastProps(TeamsTable).onDelete(platform));

beforeEach(() => {
  vi.mocked(listTeams)
    .mockReset()
    .mockResolvedValue(pageOf([platform], 3));
  vi.mocked(deleteTeam).mockReset().mockResolvedValue();
  vi.spyOn(window, "confirm").mockReturnValue(true);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("TeamsList", () => {
  describe("loading", () => {
    it("shows the loading state, then the first page of teams", async () => {
      render(<TeamsList />);

      expect(screen.getByTestId("teams-list-loading")).toBeInTheDocument();
      await screen.findByTestId("teams-table");
      expect(listTeams).toHaveBeenCalledWith({ page: 1 }, expect.any(AbortSignal));
      expect(lastProps(TeamsTable).teams).toEqual([platform]);
    });

    it("says when there are no teams", async () => {
      vi.mocked(listTeams).mockResolvedValue(pageOf([], 0));

      await renderList();

      expect(screen.getByTestId("teams-list-empty")).toBeInTheDocument();
    });

    it.each([
      [new ApiError(401), "Could not load teams: Sign in to see the list of teams"],
      [new ApiError(403), "Could not load teams: You don't have access to teams"],
      [new ApiError(500), "Could not load teams: API responded with 500"],
    ])("shows an error when loading fails (%s)", async (error, message) => {
      vi.mocked(listTeams).mockRejectedValue(error);

      await renderList();

      expect(screen.getByTestId("error-alert")).toHaveTextContent(message);
    });
  });

  describe("pagination", () => {
    it("passes the current page and page count to the pagination", async () => {
      await renderList();

      expect(lastProps(Pagination)).toMatchObject({ page: 1, pageCount: 3 });
    });

    it("loads the page picked in the pagination", async () => {
      await renderList();

      await goToPage(2);

      expect(listTeams).toHaveBeenLastCalledWith({ page: 2 }, expect.any(AbortSignal));
      expect(lastProps(Pagination).page).toBe(2);
    });

    it("goes to the last page when the current one no longer exists", async () => {
      await renderList();
      vi.mocked(listTeams).mockImplementation(async ({ page }) =>
        page > 2 ? pageOf([], 2) : pageOf([platform], 2),
      );

      await goToPage(3);

      expect(listTeams).toHaveBeenLastCalledWith({ page: 2 }, expect.any(AbortSignal));
      expect(lastProps(Pagination).page).toBe(2);
    });
  });

  describe("deleting", () => {
    it("asks first, then deletes the team and reloads the current page", async () => {
      await renderList();
      await goToPage(2);
      vi.mocked(listTeams).mockClear();

      await clickDelete();

      expect(window.confirm).toHaveBeenCalledWith("Delete Platform? This can't be undone.");
      expect(deleteTeam).toHaveBeenCalledWith(1);
      expect(listTeams).toHaveBeenCalledExactlyOnceWith({ page: 2 }, expect.any(AbortSignal));
    });

    it("does nothing when the confirmation is cancelled", async () => {
      vi.mocked(window.confirm).mockReturnValue(false);
      await renderList();

      await clickDelete();

      expect(deleteTeam).not.toHaveBeenCalled();
    });

    it("marks the team as being deleted", async () => {
      vi.mocked(deleteTeam).mockReturnValue(new Promise(() => {}));
      await renderList();

      act(() => {
        lastProps(TeamsTable).onDelete(platform);
      });

      expect(lastProps(TeamsTable).deletingId).toBe(1);
    });

    it.each([
      [new ApiError(404, "Team not found"), 'Could not delete "Platform": Team not found'],
      [new ApiError(500), 'Could not delete "Platform": API responded with 500'],
      [new TypeError("Failed"), 'Could not delete "Platform": the server can\'t be reached.'],
    ])("keeps the table and shows why deleting failed (%s)", async (error, message) => {
      vi.mocked(deleteTeam).mockRejectedValue(error);
      await renderList();

      await clickDelete();

      expect(screen.getByTestId("error-alert")).toHaveTextContent(message);
      expect(screen.getByTestId("teams-table")).toBeInTheDocument();
    });
  });
});
