import { describe, expect, it } from "vitest";
import { isInvalidCursorError } from "./invalid-cursor";

describe("isInvalidCursorError", () => {
  it("recognises errors named InvalidCursorError", () => {
    const error = new Error("bad cursor");
    error.name = "InvalidCursorError";
    expect(isInvalidCursorError(error)).toBe(true);
  });

  it("ignores other errors and non-errors", () => {
    expect(isInvalidCursorError(new Error("other"))).toBe(false);
    expect(isInvalidCursorError(null)).toBe(false);
    expect(isInvalidCursorError({ name: "InvalidCursorError" })).toBe(false);
  });
});
