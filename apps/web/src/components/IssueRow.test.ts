import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({
  default: (props: { href: string; children?: ReactNode; [key: string]: unknown }) => {
    const { href, children, ...rest } = props;
    return createElement("a", { href, ...rest }, children);
  },
}));

import type { IssueData } from "../lib/data";
import { IssueRow } from "./IssueRow";

const baseIssue: IssueData = {
  id: "issue-1",
  githubId: "123",
  nodeId: "I_1",
  repoId: "repo-1",
  repoFullName: "octocat/hello-world",
  primaryLanguage: "TypeScript",
  repoStars: 1234,
  repoGithubCreatedAt: null,
  number: 42,
  title: "Fix the thing",
  bodyExcerpt: "Short excerpt",
  state: "open",
  labels: ["bug", "good first issue"],
  commentsCount: 12,
  authorLogin: "octocat",
  githubCreatedAt: "2026-12-01T00:00:00.000Z",
  githubUpdatedAt: "2026-12-02T00:00:00.000Z",
  rating: 1300,
  ratingSource: "ai",
  ratingReasons: ["Has tests", "Touches core"],
  points: 130,
  lastSyncedAt: null,
};

describe("IssueRow", () => {
  it("renders a whole-card dialog trigger without an inline Work on this action or rating disclosure", () => {
    const html = renderToStaticMarkup(
      createElement(IssueRow, { issue: baseIssue, showRepo: true }),
    );

    expect(html).toContain('class="issue-row"');
    expect(html).toContain('class="issue-row-open"');
    expect(html).toContain('aria-haspopup="dialog"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain("octocat/hello-world");
    expect(html).toContain("Fix the thing");
    expect(html).toContain("1300 rating · 130 EXP");
    expect(html).not.toContain("Work on this");
    expect(html).not.toContain('data-testid="work-on"');
    expect(html).not.toContain("<details");
    expect(html).not.toContain("rating-reasons");
    expect(html).not.toContain("View repo");
    expect(html).not.toContain("issue-row-cue");
    expect(html).not.toContain("Details");
  });

  it("renders a cleaned excerpt without raw Markdown", () => {
    const html = renderToStaticMarkup(
      createElement(IssueRow, {
        issue: { ...baseIssue, bodyExcerpt: "### Steps\n\n- Run `pnpm test`\n- See **logs**" },
      }),
    );

    expect(html).toContain("Steps");
    expect(html).toContain("Run pnpm test");
    expect(html).toContain("See logs");
    expect(html).not.toContain("###");
    expect(html).not.toContain("`pnpm test`");
  });

  it("marks repos that are not eligible for EXP", () => {
    const html = renderToStaticMarkup(
      createElement(IssueRow, { issue: baseIssue, pointsEligible: false }),
    );

    expect(html).toContain("No EXP for this repo");
  });
});
