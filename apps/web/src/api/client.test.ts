import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, request, withQuery } from "./client";

const stubFetch = (response: Response) => {
  const fetchMock = vi.fn(async () => response);
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("withQuery", () => {
  it("adds the params in the given order", () => {
    expect(withQuery("/api/todos", { page: 1, title: "dog", status: "overdue" })).toBe(
      "/api/todos?page=1&title=dog&status=overdue",
    );
  });

  it("skips empty, null and undefined values, leaving no trailing ?", () => {
    expect(withQuery("/api/todos/summary", { title: "", ownerId: null, status: undefined })).toBe(
      "/api/todos/summary",
    );
  });

  it("encodes values", () => {
    expect(withQuery("/api/users", { name: "Ann & Bob/50%" })).toBe(
      "/api/users?name=Ann+%26+Bob%2F50%25",
    );
  });

  it("keeps a query the path already has, and replaces a repeated param", () => {
    expect(withQuery("/api/people?role=user", { name: "ad" })).toBe(
      "/api/people?role=user&name=ad",
    );
    expect(withQuery("/api/todos?page=1", { page: 3 })).toBe("/api/todos?page=3");
  });
});

describe("request", () => {
  it("GETs with the params and returns the parsed JSON", async () => {
    const fetchMock = stubFetch(Response.json({ ok: 1 }));
    const signal = new AbortController().signal;

    await expect(request("/api/users", { params: { name: "ada" }, signal })).resolves.toEqual({
      ok: 1,
    });
    expect(fetchMock).toHaveBeenCalledWith("/api/users?name=ada", { signal });
  });

  it("sends a JSON body with the method", async () => {
    const fetchMock = stubFetch(Response.json({ user: { id: "u1" } }, { status: 201 }));

    await request("/api/users", { method: "POST", body: { name: "Ada" } });

    expect(fetchMock).toHaveBeenCalledWith("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Ada" }),
    });
  });

  it("sends only the method when there is no body", async () => {
    const fetchMock = stubFetch(new Response(null, { status: 204 }));

    await expect(request("/api/users/u1", { method: "DELETE" })).resolves.toBeUndefined();
    expect(fetchMock).toHaveBeenCalledWith("/api/users/u1", { method: "DELETE" });
  });

  it("throws an ApiError with the status and the API's error message", async () => {
    stubFetch(Response.json({ error: "You can't delete your own account" }, { status: 403 }));

    const error = await request("/api/users/u1", { method: "DELETE" }).catch((err) => err);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 403,
      message: "API responded with 403",
      serverMessage: "You can't delete your own account",
    });
  });

  it("throws an ApiError without a server message when the body isn't JSON", async () => {
    stubFetch(new Response("Bad gateway", { status: 502 }));

    await expect(request("/api")).rejects.toMatchObject({
      status: 502,
      serverMessage: undefined,
    });
  });

  it("lets network errors through as they are", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("Failed to fetch");
      }),
    );

    await expect(request("/api")).rejects.toThrow(TypeError);
  });
});
