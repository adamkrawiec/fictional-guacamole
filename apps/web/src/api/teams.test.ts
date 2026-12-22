import { afterEach, describe, expect, it, vi } from "vitest";
import { deleteTeam, listTeams } from "./teams";

const stubFetch = (response: Response) => {
  const fetchMock = vi.fn(async () => response);
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("listTeams", () => {
  it("gets the requested page of teams", async () => {
    const body = {
      teams: [{ id: 1, name: "Platform", manager: null, url: "/teams/1" }],
      pagination: { page: 2, pageSize: 20, totalCount: 21, pageCount: 2 },
    };
    const fetchMock = stubFetch(Response.json(body));
    const { signal } = new AbortController();

    expect(await listTeams({ page: 2 }, signal)).toEqual(body);
    expect(fetchMock).toHaveBeenCalledWith("/api/teams?page=2", { signal });
  });
});

describe("deleteTeam", () => {
  it("sends DELETE for the team and accepts an empty answer", async () => {
    const fetchMock = stubFetch(new Response(null, { status: 204 }));

    await expect(deleteTeam(7)).resolves.toBeUndefined();
    expect(fetchMock).toHaveBeenCalledWith("/api/teams/7", { method: "DELETE" });
  });
});
