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
import { IssueDialog } from "./IssueDialog";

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
  bodyExcerpt: "Short excerpt with context.",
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

describe("IssueDialog", () => {
  it("shows the description, rating details, Assign issue CTA and Open issue GitHub link", () => {
    const html = renderToStaticMarkup(
      createElement(IssueDialog, { issue: baseIssue, onClose: () => undefined }),
    );

    expect(html).toContain('class="issue-dialog"');
    expect(html).toContain("Fix the thing");
    expect(html).toContain("Short excerpt with context.");
    expect(html).toContain('href="/repos/octocat/hello-world"');
    expect(html).toContain("1300 rating · 130 EXP");
    expect(html).toContain("source: ai");
    expect(html).toContain("Has tests");
    expect(html).toContain("Touches core");
    expect(html).toContain("bug");
    expect(html).toContain("good first issue");

    expect(html).toContain('data-testid="work-on"');
    expect(html).toContain('href="/api/claims/start?issue=issue-1"');
    expect(html).toContain("Assign issue");
    expect(html).toContain("explore-metallic-btn");

    expect(html).toContain('href="https://github.com/octocat/hello-world/issues/42"');
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noreferrer"');
    expect(html).toContain("Open issue");
  });

  it("disables Assign issue and explains why when the repo has no EXP", () => {
    const html = renderToStaticMarkup(
      createElement(IssueDialog, {
        issue: baseIssue,
        pointsEligible: false,
        onClose: () => undefined,
      }),
    );

    expect(html).toContain('title="No EXP for this repo"');
    expect(html).toContain('aria-disabled="true"');
    expect(html).toContain("disabled");
    expect(html).not.toContain('data-testid="work-on"');
    expect(html).not.toContain("/api/claims/start");
    expect(html).toContain("No EXP for this repo");
  });

  it("falls back when no description or rating reasons were recorded", () => {
    const html = renderToStaticMarkup(
      createElement(IssueDialog, {
        issue: { ...baseIssue, bodyExcerpt: null, ratingReasons: [] },
        onClose: () => undefined,
      }),
    );

    expect(html).toContain("No description was recorded for this issue.");
    expect(html).toContain("No rating explanation was recorded.");
  });
});
