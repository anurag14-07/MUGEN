import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  signIn: vi.fn(),
}));

vi.mock("@/auth", () => ({
  getAuth: () => ({ signIn: mocks.signIn }),
}));

import { GET } from "./route";

beforeEach(() => {
  mocks.signIn.mockReset();
  mocks.signIn.mockResolvedValue(
    "https://github.com/login/oauth/authorize?client_id=test&redirect_uri=https%3A%2F%2Fmugen.example%2Fapi%2Fauth%2Fcallback%2Fgithub",
  );
});

function request(query = ""): Request {
  return new Request(`https://mugen.example/login${query}`);
}

describe("GET /login", () => {
  it("starts GitHub OAuth immediately with a 303 and no-store response", async () => {
    const response = await GET(request());

    expect(mocks.signIn).toHaveBeenCalledWith("github", {
      redirect: false,
      redirectTo: "/dashboard",
    });
    expect(response.status).toBe(303);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("location")).toBe(
      "https://github.com/login/oauth/authorize?client_id=test&redirect_uri=https%3A%2F%2Fmugen.example%2Fapi%2Fauth%2Fcallback%2Fgithub",
    );
  });

  it("preserves a validated same-origin callbackUrl for claims and settings", async () => {
    await GET(request("?callbackUrl=%2Fapi%2Fclaims%2Fstart%3Fissue%3Dabc"));
    expect(mocks.signIn).toHaveBeenCalledWith("github", {
      redirect: false,
      redirectTo: "/api/claims/start?issue=abc",
    });

    mocks.signIn.mockClear();
    await GET(request("?callbackUrl=%2Fsettings%2Fprofile"));
    expect(mocks.signIn).toHaveBeenCalledWith("github", {
      redirect: false,
      redirectTo: "/settings/profile",
    });
  });

  it("falls back to /dashboard for external or malformed callback targets", async () => {
    for (const unsafe of [
      "https://evil.example/steal",
      "//evil.example/steal",
      "/\\evil.example",
      "javascript:alert(1)",
    ]) {
      mocks.signIn.mockClear();
      await GET(request(`?callbackUrl=${encodeURIComponent(unsafe)}`));
      expect(mocks.signIn).toHaveBeenCalledWith("github", {
        redirect: false,
        redirectTo: "/dashboard",
      });
    }
  });
});
