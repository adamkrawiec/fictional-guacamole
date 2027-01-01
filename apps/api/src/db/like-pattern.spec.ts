import { describe, expect, it } from "vitest";
import { escapeLikePattern, isLongEnough } from "./like-pattern";

describe("escapeLikePattern", () => {
  it("escapes the LIKE wildcards and the escape character", () => {
    expect(escapeLikePattern("100%_done\\")).toBe("100\\%\\_done\\\\");
  });

  it("leaves other text alone", () => {
    expect(escapeLikePattern("Ada Lovelace")).toBe("Ada Lovelace");
  });
});

describe("isLongEnough", () => {
  it("accepts a longer text", () => {
    expect(isLongEnough("Ada", 2)).toBe(true);
  });
});
