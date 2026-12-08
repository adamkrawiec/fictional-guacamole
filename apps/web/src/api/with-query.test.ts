import { describe, expect, it } from "vitest";
import { withQuery } from "./with-query";

describe("withQuery", () => {
  it("adds the params in the given order", () => {
    expect(withQuery("/api/todos", { page: 1, title: "dog", status: "overdue" })).toBe(
      "/api/todos?page=1&title=dog&status=overdue",
    );
  });

  it("skips empty, null and undefined values", () => {
    expect(withQuery("/api/todos", { page: 2, title: "", ownerId: null, status: undefined })).toBe(
      "/api/todos?page=2",
    );
  });

  it("returns the bare path when there are no params left", () => {
    expect(withQuery("/api/todos/summary", { title: "" })).toBe("/api/todos/summary");
  });

  it("encodes values", () => {
    expect(withQuery("/api/users", { name: "Ann & Bob/50%" })).toBe(
      "/api/users?name=Ann+%26+Bob%2F50%25",
    );
  });

  it("keeps a query the path already has", () => {
    expect(withQuery("/api/users?role=admin", { name: "ann" })).toBe(
      "/api/users?role=admin&name=ann",
    );
  });

  it("replaces a param the path already has", () => {
    expect(withQuery("/api/todos?page=1", { page: 3 })).toBe("/api/todos?page=3");
  });
});
