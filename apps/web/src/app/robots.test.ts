import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/site", () => ({
  canonicalUrl: (path: string) => `https://mugen.example${path}`,
}));

import robots from "./robots";

describe("robots", () => {
  it("advertises only the repositories sitemap", () => {
    const result = robots();
    expect(result.sitemap).toEqual(["https://mugen.example/sitemap/repos.xml"]);
    expect(result.rules).toMatchObject({
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/admin"],
    });
  });
});
