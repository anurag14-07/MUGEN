import { describe, expect, it } from "vitest";
import {
  parseTheme,
  resolveTheme,
  serializeThemeCookie,
  THEME_COOKIE_MAX_AGE,
  THEME_COOKIE_NAME,
} from "./theme";

describe("theme helpers", () => {
  it("accepts only light and dark cookie values", () => {
    expect(parseTheme("light")).toBe("light");
    expect(parseTheme("dark")).toBe("dark");
    expect(parseTheme(undefined)).toBeNull();
    expect(parseTheme(null)).toBeNull();
    expect(parseTheme("")).toBeNull();
    expect(parseTheme("Dark")).toBeNull();
    expect(parseTheme("system")).toBeNull();
    expect(parseTheme("dark; Path=/")).toBeNull();
  });

  it("prefers an explicit choice and otherwise follows the system scheme", () => {
    expect(resolveTheme("dark", false)).toBe("dark");
    expect(resolveTheme("light", true)).toBe("light");
    expect(resolveTheme(null, true)).toBe("dark");
    expect(resolveTheme(null, false)).toBe("light");
  });

  it("serializes a persistent same-site cookie without Secure on plain HTTP", () => {
    expect(serializeThemeCookie("dark")).toBe(
      `${THEME_COOKIE_NAME}=dark; Path=/; Max-Age=${THEME_COOKIE_MAX_AGE}; SameSite=Lax`,
    );
  });

  it("adds Secure on HTTPS deployments", () => {
    expect(serializeThemeCookie("light", { secure: true })).toBe(
      `${THEME_COOKIE_NAME}=light; Path=/; Max-Age=${THEME_COOKIE_MAX_AGE}; SameSite=Lax; Secure`,
    );
  });
});
