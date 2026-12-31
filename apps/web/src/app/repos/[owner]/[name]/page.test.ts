import { createElement, type ReactNode } from "react";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getRepoPage: vi.fn(),
  notFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
}));

vi.mock("next/link", () => ({
  default: (props: { href: string; children?: ReactNode; [key: string]: unknown }) => {
    const { href, children, ...rest } = props;
    return createElement("a", { href, ...rest }, children);
  },
}));
vi.mock("next/navigation", () => ({
  notFound: mocks.notFound,
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
}));
vi.mock("next/headers", () => ({
  headers: vi.fn(async () => ({ get: () => null })),
}));
vi.mock("@/lib/data", () => ({
  getRepoPage: mocks.getRepoPage,
}));
vi.mock("@/components/IssueRow", () => ({
  IssueRow: ({ issue }: { issue: { title: string } }) =>
    createElement("article", { "data-testid": "issue-row" }, issue.title),
}));
vi.mock("@/lib/site", () => ({
  canonicalUrl: (path: string) => `https://mugen.example${path}`,
  pageTitle: (page: string) => `${page} · MUGEN`,
  SITE_NAME: "MUGEN",
  SITE_TAGLINE: "Find a welcoming open-source repo.",
}));

import RepoPage, { generateMetadata } from "./page";

const ISSUE = {
  id: "issue-1",
  githubId: "123",
  nodeId: "I_1",
  repoId: "repo-1",
  repoFullName: "acme/widget",
  primaryLanguage: "TypeScript",
  repoStars: 1234,
  repoGithubCreatedAt: "2024-01-01T00:00:00.000Z",
  number: 42,
  title: "Fix the thing",
  bodyExcerpt: "Short excerpt",
  state: "open",
  labels: ["bug"],
  commentsCount: 2,
  authorLogin: "octocat",
  githubCreatedAt: "2026-12-01T00:00:00.000Z",
  githubUpdatedAt: "2026-12-02T00:00:00.000Z",
  lastSyncedAt: null,
  rating: 1300,
  ratingSource: "ai",
  ratingReasons: [],
  points: 130,
  difficulty: null,
};

function repo(overrides: Record<string, unknown> = {}) {
  return {
    id: "repo-1",
    githubId: "456",
    nodeId: "R_1",
    owner: "acme",
    name: "widget",
    fullName: "acme/widget",
    description: "A friendly widget toolkit.",
    summary: "Handy widget toolkit for small teams.",
    primaryLanguage: "TypeScript",
    topics: ["cli"],
    licenseSpdx: "MIT",
    stars: 1200,
    forks: 80,
    openIssuesCount: 2,
    pushedAt: "2026-12-20T00:00:00.000Z",
    githubCreatedAt: "2024-01-01T00:00:00.000Z",
    defaultBranch: "main",
    isArchived: false,
    isFork: false,
    status: "listed",
    listedAt: "2026-01-01T00:00:00.000Z",
    lastSyncedAt: "2026-12-20T00:00:00.000Z",
    trendingScore: "10",
    beginnerIssueCount: 1,
    maintainers: [{ login: "octocat", source: "codeowners", rank: 1 }],
    issues: [ISSUE],
    nextCursor: null,
    pointsEligible: true,
    ...overrides,
  };
}

function clean(html: string): string {
  return html.replace(/<!-- -->/g, "");
}

async function renderPage(searchParams: Record<string, string> = {}): Promise<string> {
  const element = await RepoPage({
    params: Promise.resolve({ owner: "acme", name: "widget" }),
    searchParams: Promise.resolve(searchParams),
  });
  return clean(renderToString(element));
}

beforeEach(() => {
  mocks.getRepoPage.mockReset();
  mocks.notFound.mockClear();
  mocks.getRepoPage.mockResolvedValue(repo());
});

describe("repo detail metadata", () => {
  it("publishes a canonical page and repository-specific Open Graph card", async () => {
    const metadata = await generateMetadata({
      params: Promise.resolve({ owner: "acme", name: "widget" }),
      searchParams: Promise.resolve({}),
    });

    expect(metadata.title).toBe("acme/widget · MUGEN");
    expect(metadata.description).toBe("Handy widget toolkit for small teams.");
    expect(metadata.alternates?.canonical).toBe("https://mugen.example/repos/acme/widget");
    expect(metadata.openGraph?.images).toEqual([
      {
        url: "https://mugen.example/repos/acme/widget/opengraph-image",
        width: 1200,
        height: 630,
        alt: "acme/widget on MUGEN",
      },
    ]);
  });

  it("calls notFound for missing or unlisted repositories", async () => {
    mocks.getRepoPage.mockResolvedValueOnce(null);
    await expect(
      generateMetadata({
        params: Promise.resolve({ owner: "ghost", name: "missing" }),
        searchParams: Promise.resolve({}),
      }),
    ).rejects.toThrow("NEXT_NOT_FOUND");
    expect(mocks.notFound).toHaveBeenCalled();

    mocks.notFound.mockClear();
    mocks.getRepoPage.mockResolvedValueOnce(repo({ status: "pending" }));
    await expect(
      generateMetadata({
        params: Promise.resolve({ owner: "acme", name: "widget" }),
        searchParams: Promise.resolve({}),
      }),
    ).rejects.toThrow("NEXT_NOT_FOUND");
    expect(mocks.notFound).toHaveBeenCalled();
  });
});

describe("RepoPage", () => {
  it("links to GitHub issues and hides the beginner section when there are none", async () => {
    mocks.getRepoPage.mockResolvedValue(repo({ beginnerIssueCount: 0 }));
    const html = await renderPage();

    expect(html).toContain("View on GitHub");
    expect(html).toContain('href="https://github.com/acme/widget/issues"');
    expect(html).toContain("Issues on GitHub");
    expect(html).not.toContain("Good for beginners");
    expect(html).not.toContain("Response-time and setup notes");
  });

  it("shows the beginner section only when good first issues exist", async () => {
    mocks.getRepoPage.mockResolvedValue(repo({ beginnerIssueCount: 3 }));
    const html = await renderPage();
    expect(html).toContain("Good for beginners");
    expect(html).toContain("3</strong> open issues labelled");
  });

  it("distinguishes an unsynced repository with no issues from an empty GitHub issue list", async () => {
    mocks.getRepoPage.mockResolvedValue(repo({ issues: [], openIssuesCount: 0 }));
    const emptyHtml = await renderPage();
    expect(emptyHtml).toContain("This repository has no open issues on GitHub right now.");
    expect(emptyHtml).not.toContain("No issues to show yet");
    expect(emptyHtml).not.toContain('class="filter-form"');
    expect(emptyHtml).not.toContain("Clear filters");

    mocks.getRepoPage.mockResolvedValue(repo({ issues: [], openIssuesCount: 8 }));
    const pendingHtml = await renderPage();
    expect(pendingHtml).toContain("No open issues are available to show yet.");
    expect(pendingHtml).toContain("check GitHub");
    expect(pendingHtml).not.toContain('class="filter-form"');
  });

  it("keeps filters and clear link when active filters match nothing", async () => {
    mocks.getRepoPage.mockResolvedValue(repo({ issues: [], openIssuesCount: 2 }));
    const html = await renderPage({ label: "docs" });

    expect(html).toContain('class="filter-form"');
    expect(html).toContain("No issues match those filters");
    expect(html).toContain("Clear filters");
    expect(html).not.toContain("No open issues are available to show yet.");
  });

  it("discloses the sync cap and links to the full GitHub issue list", async () => {
    mocks.getRepoPage.mockResolvedValue(repo({ openIssuesCount: 2000 }));
    const html = await renderPage();

    expect(html).toContain("GitHub reports 2,000 open issues.");
    expect(html).toContain("1,250 most recently updated ones");
    expect(html).toContain("see the rest on GitHub");
    expect(html).toContain('href="https://github.com/acme/widget/issues"');
  });

  it("retries without an invalid cursor and explains what happened", async () => {
    const invalid = new Error("bad cursor");
    invalid.name = "InvalidCursorError";
    mocks.getRepoPage.mockRejectedValueOnce(invalid).mockResolvedValueOnce(repo());

    const html = await renderPage({ cursor: "bogus", label: "bug" });

    expect(mocks.getRepoPage).toHaveBeenNthCalledWith(
      1,
      "acme",
      "widget",
      expect.objectContaining({ cursor: "bogus", label: "bug" }),
    );
    expect(mocks.getRepoPage).toHaveBeenNthCalledWith(
      2,
      "acme",
      "widget",
      expect.not.objectContaining({ cursor: expect.anything() }),
    );
    expect(html).toContain("That page link was no longer valid");
    expect(html).toContain("Fix the thing");
  });
});
