import { afterEach, describe, expect, it, vi } from "vitest";
import { deleteUser, getUser, listUsers, saveUser, searchUsers } from "./users";

const stubFetch = (response: Response) => {
  const fetchMock = vi.fn(async () => response);
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
};

const ada = { id: "u1", name: "Ada", email: "ada@example.com" };

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("listUsers", () => {
  it("returns the users, filtered by name when one is given", async () => {
    const fetchMock = stubFetch(Response.json({ users: [ada] }));

    await expect(listUsers({ name: "ad" })).resolves.toEqual([ada]);
    expect(fetchMock).toHaveBeenCalledWith("/api/users?name=ad", expect.anything());
  });

  it("requests every user without a name", async () => {
    const fetchMock = stubFetch(Response.json({ users: [] }));

    await listUsers({ name: "" });

    expect(fetchMock).toHaveBeenCalledWith("/api/users", expect.anything());
  });
});

describe("getUser", () => {
  it("returns one user, with the id encoded", async () => {
    const fetchMock = stubFetch(Response.json({ user: ada }));

    await expect(getUser("u/1")).resolves.toEqual(ada);
    expect(fetchMock).toHaveBeenCalledWith("/api/users/u%2F1", expect.anything());
  });
});

describe("searchUsers", () => {
  it("adds the name to the endpoint's own query", async () => {
    const fetchMock = stubFetch(Response.json({ users: [ada] }));

    await expect(searchUsers("/api/people?role=user", "ad")).resolves.toEqual([ada]);
    expect(fetchMock).toHaveBeenCalledWith("/api/people?role=user&name=ad", expect.anything());
  });
});

describe("searchUsers with a limit", () => {
  it("asks for that many users, without a name", async () => {
    const fetchMock = stubFetch(Response.json({ users: [] }));

    await searchUsers("/api/users", "", undefined, 10);

    expect(fetchMock).toHaveBeenCalledWith("/api/users?limit=10", expect.anything());
  });
});

describe("saveUser", () => {
  it("sends the values with the method and returns the saved user", async () => {
    const fetchMock = stubFetch(Response.json({ user: ada }));
    const values = { name: "Ada", email: "ada@example.com" };

    await expect(saveUser("/api/users/u1", "PATCH", values)).resolves.toEqual(ada);
    expect(fetchMock).toHaveBeenCalledWith("/api/users/u1", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
  });
});

describe("deleteUser", () => {
  it("DELETEs the path the API gave", async () => {
    const fetchMock = stubFetch(new Response(null, { status: 204 }));

    await deleteUser("/api/users/u1");

    expect(fetchMock).toHaveBeenCalledWith("/api/users/u1", { method: "DELETE" });
  });
});
