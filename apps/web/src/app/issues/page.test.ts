import { createElement, type ReactNode } from "react";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getFacets: vi.fn(),
  getIssuesExplorer: vi.fn(),
}));

vi.mock("next/link", () => ({
  default: (props: { href: string; children?: ReactNode; [key: string]: unknown }) => {
    const { href, children, ...rest } = props;
    return createElement("a", { href, ...rest }, children);
  },
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
}));
vi.mock("@/lib/data", () => ({
  getFacets: mocks.getFacets,
  getIssuesExplorer: mocks.getIssuesExplorer,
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

import IssuesPage, { metadata } from "./page";

const ISSUE = {
  id: "issue-1",
  githubId: "123",
  nodeId: "I_1",
  repoId: "repo-1",
  repoFullName: "octocat/hello-world",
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

beforeEach(() => {
  mocks.getFacets.mockReset();
  mocks.getIssuesExplorer.mockReset();
  mocks.getFacets.mockResolvedValue({ languages: ["TypeScript"], topics: [], licenses: [] });
  mocks.getIssuesExplorer.mockResolvedValue({ items: [ISSUE], nextCursor: null });
});

async function renderPage(params: Record<string, string> = {}): Promise<string> {
  const element = await IssuesPage({ searchParams: Promise.resolve(params) });
  return renderToString(element).replace(/<!-- -->/g, "");
}

describe("IssuesPage", () => {
  it("publishes per-page metadata with Open Graph data", () => {
    expect(metadata.alternates?.canonical).toBe("https://mugen.example/issues");
    expect(metadata.openGraph).toMatchObject({
      title: "Issues · MUGEN",
      url: "https://mugen.example/issues",
    });
  });

  it("exposes a section heading for the results list", async () => {
    const html = await renderPage();
    expect(html).toContain('id="issues-results-heading"');
    expect(html).toContain("Open issues");
    expect(html).toContain('aria-labelledby="issues-results-heading"');
    expect(html).toContain("Fix the thing");
  });

  it("retries without an invalid cursor and explains what happened", async () => {
    const invalid = new Error("bad cursor");
    invalid.name = "InvalidCursorError";
    mocks.getIssuesExplorer.mockRejectedValueOnce(invalid).mockResolvedValueOnce({
      items: [ISSUE],
      nextCursor: null,
    });

    const html = await renderPage({ cursor: "bogus", label: "bug" });

    expect(mocks.getIssuesExplorer).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ cursor: "bogus", label: "bug" }),
    );
    expect(mocks.getIssuesExplorer).toHaveBeenNthCalledWith(
      2,
      expect.not.objectContaining({ cursor: expect.anything() }),
    );
    expect(html).toContain("That page link was no longer valid");
    expect(html).toContain("Fix the thing");
  });

  it("distinguishes an empty explorer from filters with no matches", async () => {
    mocks.getIssuesExplorer.mockResolvedValue({ items: [], nextCursor: null });

    const unfiltered = await renderPage();
    expect(unfiltered).toContain("No open issues yet");
    expect(unfiltered).not.toContain("Clear all filters");

    const filtered = await renderPage({ label: "docs" });
    expect(filtered).toContain("No issues match those filters");
    expect(filtered).toContain("Clear all filters");
  });
});
