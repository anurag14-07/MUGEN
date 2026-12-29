import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getTrendingRepos: vi.fn(),
}));

vi.mock("next/link", () => ({
  default: (props: { href: string; children?: ReactNode; [key: string]: unknown }) => {
    const { href, children, ...rest } = props;
    return createElement("a", { href, ...rest }, children);
  },
}));
vi.mock("@/lib/data", () => ({
  getTrendingRepos: mocks.getTrendingRepos,
}));
vi.mock("@/lib/viewer", () => ({
  getViewer: vi.fn(async () => null),
  getViewerSafe: vi.fn(async () => null),
}));

import HomePage from "./page";

function clean(html: string): string {
  return html.replace(/<!-- -->/g, "");
}

function textOnly(html: string): string {
  return clean(html).replace(/<[^>]+>/g, "");
}

beforeEach(() => {
  mocks.getTrendingRepos.mockReset();
  mocks.getTrendingRepos.mockResolvedValue([]);
});

describe("HomePage", () => {
  it("renders the metallic Explore Projects CTA and no secondary share-repo button", async () => {
    const html = clean(renderToStaticMarkup(await HomePage()));
    expect(html).toContain('href="/projects"');
    expect(html).toContain('class="explore-metallic-btn"');
    expect(html).toContain("Explore Projects");
    expect(html).not.toContain("Open-source companion");
    expect(html).not.toContain("Share your repo");
    const hero = html.slice(0, html.indexOf("</section>") + "</section>".length);
    expect(hero).not.toContain("<button");
    expect(html).not.toContain('style="');
    expect(html).not.toContain("<style");
  });

  it("removes the old cursor hint from the hero", async () => {
    const html = clean(renderToStaticMarkup(await HomePage()));
    expect(html).not.toContain("Move your cursor");
    expect(html).not.toContain("home-hero-hint");
  });

  it("renders both editorial guide sections with the Octocat aside beside section three only", async () => {
    const html = clean(renderToStaticMarkup(await HomePage()));
    const text = textOnly(html);
    expect(text).toContain("The directory");
    expect(text).toContain("What is MUGEN?");
    expect(text).toContain("Your first issue");
    expect(text).toContain("How to pick your first issue");
    expect(html).toContain('id="what-is-mugen"');
    expect(html).toContain('id="how-to-pick-issue"');
    expect(text).toContain("A hand-reviewed catalog of open-source");
    expect(text).toContain("repositories and their starter issues.");
    expect(text).toContain("Start with a language you know and a scope");
    expect(text).toContain("you can finish in one sitting.");
    expect(html).toContain("Every repository is reviewed by hand");
    expect(html).toContain("Filter by a language you know");
    expect(html).toContain('class="guide-pick-layout"');
    expect(html).toContain('class="guide-aside"');
    expect(html).toContain('class="guide-octocat"');
    expect(html).not.toContain("guide-eyebrow-index");
    expect(html).not.toContain("guide-point-number");

    // Section 2 is outside the two-column pick layout; the aside lives inside it.
    const pickLayoutStart = html.indexOf('class="guide-pick-layout"');
    expect(html.indexOf('id="what-is-mugen"')).toBeLessThan(pickLayoutStart);
    expect(html.indexOf('id="how-to-pick-issue"')).toBeGreaterThan(pickLayoutStart);
    expect(html.indexOf('class="guide-aside"')).toBeGreaterThan(pickLayoutStart);
    expect(html.indexOf("home-hero")).toBeLessThan(html.indexOf("home-guide"));
    expect(html).not.toContain("<script");
    expect(html).not.toContain('style="');
  });

  it("marks hero and guide content for directional scroll reveals", async () => {
    const html = clean(renderToStaticMarkup(await HomePage()));
    expect(html.match(/class="home-hero-title-line[^"]*" data-reveal="hero-line"/g)).toHaveLength(
      3,
    );
    expect(html).toContain('class="home-hero-lede" data-reveal="hero-lede"');
    expect(html).toContain('data-reveal="guide-title"');
    expect(html).toContain('data-reveal="guide-subtitle"');
    expect(html.match(/data-reveal="guide-point"/g)).toHaveLength(9);
    expect(html).toContain('data-reveal="guide-aside"');
    expect(html).toContain('data-from="down"');
    expect(html).toContain('data-from="left"');
    expect(html).toContain('data-from="up"');
    expect(html).toContain('data-from="right"');
    expect(html).toMatch(/class="reveal-word reveal-delay-[0-7]"/);
    expect(html).not.toContain('style="');
  });

  it("shows the first honest guide link in the Octocat box when the catalog is empty", async () => {
    const html = clean(renderToStaticMarkup(await HomePage()));
    expect(html).toContain("Browse the catalog");
    expect(html).toContain('href="/projects"');
    expect(html).toContain("Start with the catalog");
    expect(html.match(/class="guide-rec(?:"| )/g)?.length).toBe(1);
    expect(html).not.toContain("View repository");
    expect(html.match(/class="guide-stage-issue guide-recs"/g)?.length).toBe(1);
    expect(html).not.toContain('href="/how-points-work"');
  });

  it("feeds real repository rows from getTrendingRepos into the Octocat box", async () => {
    mocks.getTrendingRepos.mockResolvedValue([
      {
        id: "repo-1",
        githubId: "1001",
        nodeId: "R_1",
        owner: "acme",
        name: "widget",
        fullName: "acme/widget",
        description: "A real repository description",
        summary: "Curated widget summary",
        primaryLanguage: "TypeScript",
        topics: [],
        licenseSpdx: "MIT",
        stars: 420,
        forks: 10,
        openIssuesCount: 5,
        pushedAt: "2026-12-20T12:00:00.000Z",
        githubCreatedAt: "2024-01-01T00:00:00.000Z",
        defaultBranch: "main",
        isArchived: false,
        isFork: false,
        status: "listed",
        listedAt: "2025-01-01T00:00:00.000Z",
        lastSyncedAt: "2026-12-20T12:00:00.000Z",
        trendingScore: "1.0",
        beginnerIssueCount: 3,
      },
    ]);
    const html = clean(renderToStaticMarkup(await HomePage()));
    expect(mocks.getTrendingRepos).toHaveBeenCalledWith(6);
    expect(html).toContain("acme/widget");
    expect(html).toContain("TypeScript · 3 good first issues · 420 stars");
    expect(html).toContain('href="/repos/acme/widget"');
    expect(html).toContain("Hand-reviewed repository");
    expect(html).not.toContain("Browse the catalog");
    expect(html).not.toContain('href="/repos/acme/widget#issue-');
    expect(html).not.toContain("No rated open issue right now");
  });

  it("shows one popular repository at a time in the Octocat box", async () => {
    const repo = (index: number) => ({
      id: `repo-${index}`,
      githubId: String(1000 + index),
      nodeId: `R_${index}`,
      owner: "acme",
      name: `repo-${index}`,
      fullName: `acme/repo-${index}`,
      description: `Description ${index}`,
      summary: `Summary ${index}`,
      primaryLanguage: "TypeScript",
      topics: [],
      licenseSpdx: "MIT",
      stars: 500 - index,
      forks: 10,
      openIssuesCount: 2,
      pushedAt: "2026-12-20T12:00:00.000Z",
      githubCreatedAt: "2024-01-01T00:00:00.000Z",
      defaultBranch: "main",
      isArchived: false,
      isFork: false,
      status: "listed",
      listedAt: "2025-01-01T00:00:00.000Z",
      lastSyncedAt: "2026-12-20T12:00:00.000Z",
      trendingScore: "1.0",
      beginnerIssueCount: 1,
    });
    mocks.getTrendingRepos.mockResolvedValue([repo(1), repo(2), repo(3), repo(4)]);
    const html = clean(renderToStaticMarkup(await HomePage()));
    const octocat = html.slice(html.indexOf('class="guide-octocat"'));
    expect(html.match(/class="guide-rec(?:"| )/g)?.length).toBe(1);
    expect(octocat).toContain('href="/repos/acme/repo-1"');
    expect(octocat).not.toContain('href="/repos/acme/repo-2"');
    expect(octocat).not.toContain('href="/repos/acme/repo-3"');
    expect(octocat).not.toContain("/repos/acme/repo-4");
  });

  it("opens the real lowest-rated issue and shows its facts for a repository with an open issue", async () => {
    mocks.getTrendingRepos.mockResolvedValue([
      {
        id: "repo-1",
        githubId: "1001",
        nodeId: "R_1",
        owner: "acme",
        name: "widget",
        fullName: "acme/widget",
        description: "A real repository description",
        summary: null,
        primaryLanguage: "Rust",
        topics: [],
        licenseSpdx: "MIT",
        stars: 1500,
        forks: 10,
        openIssuesCount: 5,
        pushedAt: "2026-12-20T12:00:00.000Z",
        githubCreatedAt: "2024-01-01T00:00:00.000Z",
        defaultBranch: "main",
        isArchived: false,
        isFork: false,
        status: "listed",
        listedAt: "2025-01-01T00:00:00.000Z",
        lastSyncedAt: "2026-12-20T12:00:00.000Z",
        trendingScore: "1.0",
        beginnerIssueCount: 1,
        openIssue: {
          id: "issue-42",
          number: 17,
          title: "Fix the parser panic on empty input",
          rating: 2,
          points: 50,
          labels: ["good first issue"],
        },
      },
    ]);
    const html = clean(renderToStaticMarkup(await HomePage()));
    expect(html).toContain("#17 · Fix the parser panic on empty input");
    expect(html).toContain('href="/repos/acme/widget"');
    expect(html).not.toContain('href="/repos/acme/widget#issue-');
    expect(html).toContain("Issue #17 is open");
    expect(html).not.toContain("No rated open issue right now");
  });
});
