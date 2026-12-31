import { afterEach, describe, expect, it, vi } from "vitest";
import {
  addTeamMember,
  createTeam,
  deleteTeam,
  getTeam,
  listTeamMembers,
  listTeams,
  removeTeamMember,
  updateTeam,
} from "./teams";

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

describe("getTeam", () => {
  it("gets the team with the given id, escaped", async () => {
    const team = { id: 7, name: "Platform", manager: null, url: "/teams/7" };
    const fetchMock = stubFetch(Response.json({ team }));
    const { signal } = new AbortController();

    expect(await getTeam("7/x", signal)).toEqual(team);
    expect(fetchMock).toHaveBeenCalledWith("/api/teams/7%2Fx", { signal });
  });
});

describe("createTeam", () => {
  it("posts the name and the manager and returns the created team", async () => {
    const team = {
      id: 1,
      name: "Platform",
      manager: { id: "u1", name: "Ada" },
      url: "/teams/1",
    };
    const fetchMock = stubFetch(Response.json({ team }, { status: 201 }));

    expect(await createTeam({ name: "Platform", managerId: "u1" })).toEqual(team);
    expect(fetchMock).toHaveBeenCalledWith("/api/teams", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Platform", managerId: "u1" }),
    });
  });
});

describe("updateTeam", () => {
  it("patches the team with the name and the manager and returns the saved team", async () => {
    const team = { id: 7, name: "Platform", manager: null, url: "/teams/7" };
    const fetchMock = stubFetch(Response.json({ team }));

    expect(await updateTeam(7, { name: "Platform", managerId: null })).toEqual(team);
    expect(fetchMock).toHaveBeenCalledWith("/api/teams/7", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Platform", managerId: null }),
    });
  });
});

describe("deleteTeam", () => {
  it("sends DELETE for the team and accepts an empty answer", async () => {
    const fetchMock = stubFetch(new Response(null, { status: 204 }));

    await expect(deleteTeam(7)).resolves.toBeUndefined();
    expect(fetchMock).toHaveBeenCalledWith("/api/teams/7", { method: "DELETE" });
  });
});

describe("listTeamMembers", () => {
  it("gets the members of the team", async () => {
    const members = [{ id: "u1", name: "Ada" }];
    const fetchMock = stubFetch(Response.json({ members }));
    const { signal } = new AbortController();

    expect(await listTeamMembers(7, signal)).toEqual(members);
    expect(fetchMock).toHaveBeenCalledWith("/api/teams/7/members", { signal });
  });
});

describe("removeTeamMember", () => {
  it("sends DELETE for the member, escaped, and accepts an empty answer", async () => {
    const fetchMock = stubFetch(new Response(null, { status: 204 }));

    await expect(removeTeamMember(7, "u/1")).resolves.toBeUndefined();
    expect(fetchMock).toHaveBeenCalledWith("/api/teams/7/members/u%2F1", { method: "DELETE" });
  });
});

describe("addTeamMember", () => {
  it("posts the user id and returns the added member", async () => {
    const member = { id: "u2", name: "Alan" };
    const fetchMock = stubFetch(Response.json({ member }, { status: 201 }));

    expect(await addTeamMember(7, "u2")).toEqual(member);
    expect(fetchMock).toHaveBeenCalledWith("/api/teams/7/members", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: "u2" }),
    });
  });
});
