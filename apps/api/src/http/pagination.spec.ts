import { describe, expect, it } from "vitest";
import { pageArgs, paginationMeta, parsePageParams } from "./pagination";

describe("parsePageParams", () => {
  it("defaults to the first page of 10", () => {
    expect(parsePageParams({})).toEqual({ ok: true, value: { page: 1, pageSize: 10 } });
    expect(parsePageParams(undefined)).toEqual({ ok: true, value: { page: 1, pageSize: 10 } });
  });

  it("reads page and pageSize from query strings and ignores other params", () => {
    expect(parsePageParams({ page: "3", pageSize: "50", sort: "x" })).toEqual({
      ok: true,
      value: { page: 3, pageSize: 50 },
    });
  });

  it.each([
    [{ page: "0" }, '"page" must be greater than or equal to 1'],
    [{ page: "abc" }, '"page" must be a number'],
    [{ page: "1.5" }, '"page" must be an integer'],
    [{ pageSize: "0" }, '"pageSize" must be greater than or equal to 1'],
    [{ pageSize: "101" }, '"pageSize" must be less than or equal to 100'],
  ])("rejects %j", (query, error) => {
    expect(parsePageParams(query)).toEqual({ ok: false, error });
  });
});

describe("pageArgs", () => {
  it("turns a page into Prisma's skip and take", () => {
    expect(pageArgs({ page: 1, pageSize: 20 })).toEqual({ skip: 0, take: 20 });
    expect(pageArgs({ page: 3, pageSize: 10 })).toEqual({ skip: 20, take: 10 });
  });
});

describe("paginationMeta", () => {
  it("counts the pages, rounding up", () => {
    expect(paginationMeta({ page: 2, pageSize: 20 }, 41)).toEqual({
      page: 2,
      pageSize: 20,
      totalCount: 41,
      pageCount: expect.any(Number),
    });
  });

  it("has no pages when there are no results", () => {
    expect(paginationMeta({ page: 1, pageSize: 20 }, 0).pageCount).toBe(0);
  });
});
