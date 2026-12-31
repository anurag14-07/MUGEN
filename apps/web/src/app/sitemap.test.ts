import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ getAllListedRepos: vi.fn() }));

vi.mock("@/lib/data", () => ({ getAllListedRepos: mocks.getAllListedRepos }));
vi.mock("@/lib/site", () => ({
  canonicalUrl: (path: string) => `https://mugen.example${path}`,
}));

import sitemap, { generateSitemaps } from "./sitemap";

beforeEach(() => {
  mocks.getAllListedRepos.mockReset();
  mocks.getAllListedRepos.mockResolvedValue([
    { owner: "acme", name: "widget", pushedAt: "2026-12-20T00:00:00.000Z" },
  ]);
});

describe("sitemap", () => {
  it("publishes only the repos sitemap", () => {
    expect(generateSitemaps()).toEqual([{ id: "repos" }]);
  });

  it("lists static pages and repositories without fragment-only issue URLs", async () => {
    const entries = await sitemap({ id: Promise.resolve("repos") });

    expect(entries.map((entry) => entry.url)).toEqual([
      "https://mugen.example/",
      "https://mugen.example/projects",
      "https://mugen.example/issues",
      "https://mugen.example/about",
      "https://mugen.example/how-points-work",
      "https://mugen.example/repos/acme/widget",
    ]);
    expect(entries.some((entry) => entry.url.includes("#"))).toBe(false);
  });
});
