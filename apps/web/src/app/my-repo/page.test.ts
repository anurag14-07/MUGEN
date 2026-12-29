import { createElement, type ReactNode } from "react";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getClaimActor: vi.fn(),
  getDb: vi.fn(() => ({})),
  listUserSubmissions: vi.fn(),
  signInWithGitHub: vi.fn(async () => undefined),
  signOutOfOsQuest: vi.fn(async () => undefined),
}));

vi.mock("next/link", () => ({
  default: (props: { href: string; children?: ReactNode; [key: string]: unknown }) => {
    const { href, children, ...rest } = props;
    return createElement("a", { href, ...rest }, children);
  },
}));
vi.mock("@/lib/claim-auth", () => ({ getClaimActor: mocks.getClaimActor }));
vi.mock("@/lib/db", () => ({ getDb: mocks.getDb }));
vi.mock("@osquest/db", () => ({
  InvalidCursorError: class InvalidCursorError extends Error {},
  listUserSubmissions: mocks.listUserSubmissions,
}));
vi.mock("@/app/login/actions", () => ({
  signInWithGitHub: mocks.signInWithGitHub,
  signOutOfOsQuest: mocks.signOutOfOsQuest,
}));
vi.mock("@/components/SubmissionForm", () => ({
  SubmissionForm: ({ submitterLogin }: { submitterLogin: string }) =>
    createElement(
      "form",
      { "data-testid": "submission-form", "data-login": submitterLogin },
      "Submission form",
    ),
}));

import MyRepoPage from "./page";

const USER_ID = "11111111-1111-4111-8111-111111111111";
const NOW = new Date("2026-12-19T12:00:00.000Z");

function submission(overrides: Record<string, unknown> = {}) {
  return {
    id: "22222222-2222-4222-8222-222222222222",
    submittedBy: USER_ID,
    repoUrl: "https://github.com/octocat/tool",
    owner: "octocat",
    name: "tool",
    fullName: "octocat/tool",
    pitch: "A detailed pitch about a welcoming repository for new contributors.",
    submitterIsOwner: null,
    submitterDeclaredMaintainer: true,
    status: "pending",
    checkState: "checked",
    facts: null,
    gates: [
      { gate: "license", passed: true, message: "No license file was found." },
      { gate: "open_issues", passed: false, message: "Fewer than 3 open issues (1 found)." },
    ],
    checkedAt: NOW,
    checkError: null,
    rejectReason: null,
    reviewedBy: null,
    createdAt: NOW,
    reviewedAt: null,
    curatedSummary: null,
    difficultyHint: null,
    difficultyHintCount: null,
    projectName: null,
    wantedSupport: null,
    decisionMessage: null,
    ...overrides,
  };
}

function cleanText(html: string): string {
  return html
    .replace(/<!-- -->/g, "")
    .replace(/<[^>]+>/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

async function renderPage(params: Record<string, string | string[]> = {}): Promise<string> {
  const page = await MyRepoPage({ searchParams: Promise.resolve(params) });
  return renderToString(page).replace(/<!-- -->/g, "");
}

function mockSignedIn(): void {
  mocks.getClaimActor.mockResolvedValue({
    kind: "authenticated",
    actor: { id: USER_ID, login: "octocat", githubId: "1" },
  });
}

beforeEach(() => {
  for (const mock of Object.values(mocks)) mock.mockReset();
  mocks.getDb.mockReturnValue({});
  mocks.signInWithGitHub.mockResolvedValue(undefined);
  mocks.signOutOfOsQuest.mockResolvedValue(undefined);
});

describe("MyRepoPage", () => {
  it("shows the unboxed benefits first, then the four unnumbered steps and a sticky glow login panel", async () => {
    mocks.getClaimActor.mockResolvedValue({ kind: "unauthenticated" });
    const html = await renderPage();

    // Benefits sit outside any box before the two-column docs.
    expect(html).toContain("How MUGEN can help your project");
    expect(html).toContain('class="my-repo-help"');
    expect(html).toContain("Beginner-friendly filtering");
    expect(html).toContain("EXP rewards");
    expect(html.indexOf("How MUGEN can help your project")).toBeLessThan(
      html.indexOf("How to share your own project"),
    );

    // Steps are unboxed, unnumbered, separated by rules and only the four kept steps remain.
    expect(html).toContain("How to share your own project");
    expect(html).toContain("Sign in with GitHub");
    expect(html).toContain("Paste your GitHub link");
    expect(html).toContain("Describe the project");
    expect(html).toContain("Tell us what you want");
    expect(html).not.toContain("Enter a project name");
    expect(html).not.toContain("Automated availability check");
    expect(html).not.toContain("Curator decision in-app");
    expect(html).not.toContain("05");
    expect(html).not.toContain("06");
    expect(html).not.toContain("my-repo-step-number");
    expect(html).not.toContain("my-repo-card");
    expect(html.match(/<li\b/g)?.length).toBe(9); // 5 benefits + 4 steps

    // Right panel is sticky, sits on the page canvas with the glow treatment and only offers GitHub login.
    expect(html).toContain('class="my-repo-form-panel my-repo-login-panel my-repo-panel"');
    expect(html).not.toContain("enchant-panel");
    expect(html).toContain("SUBMIT A PROJECT");
    expect(html).toContain("Log in with GitHub");
    expect(html).toContain('name="callbackUrl"');
    expect(html).toContain('value="/my-repo"');
    expect(html).not.toContain("submission-form");
    expect(html).not.toContain("Tell us about your repository");
    expect(html).not.toContain("Signed in as");
    expect(html).not.toContain('id="track-your-projects"');
    expect(mocks.listUserSubmissions).not.toHaveBeenCalled();
    expect(mocks.getDb).not.toHaveBeenCalled();
  });

  it("shows the guide and a banned sign-out state without the form or enchant shade", async () => {
    mocks.getClaimActor.mockResolvedValue({ kind: "banned" });
    const html = await renderPage();

    expect(html).toContain("How to share your own project");
    expect(html).toContain("How MUGEN can help your project");
    expect(html).toContain("Submissions are unavailable for this account.");
    expect(html).toContain("Sign out");
    expect(html).not.toContain("submission-form");
    expect(html).not.toContain("Log in with GitHub");
    expect(html).not.toContain("enchant-panel");
    expect(html).not.toContain('id="track-your-projects"');
    expect(mocks.listUserSubmissions).not.toHaveBeenCalled();
  });

  it("renders the transparent glowing submission form and Track your projects section when signed in", async () => {
    mockSignedIn();
    mocks.listUserSubmissions.mockResolvedValue({ items: [], nextCursor: null });
    const html = await renderPage();

    expect(html).toContain('<h1 data-reveal="words">');
    expect(cleanText(html)).toContain("Share your own project");
    expect(html).toContain("How to share your own project");
    expect(html).toContain("How MUGEN can help your project");
    expect(html).toContain("Signed in as octocat");
    expect(html).toContain('data-login="octocat"');
    expect(html).toContain('class="my-repo-form-panel my-repo-share-panel my-repo-panel"');
    expect(html).toContain('id="share-your-project"');
    expect(html).not.toContain("enchant-panel");
    expect(html).toContain("All three fields are required");
    expect(html).not.toContain("All four fields are required");
    expect(html).not.toContain("Project name");
    expect(html).not.toContain("my-repo-form-foot");
    expect(html).not.toContain("Already submitted?");
    expect(html).not.toContain("/my/submissions");
    expect(html).not.toContain("my-repo-card");
    expect(html).not.toContain("Log in with GitHub");

    // The submission history sits beneath the form section, renamed.
    expect(cleanText(html)).toContain("Track your projects");
    expect(html).toContain('id="track-your-projects"');
    expect(html.indexOf('id="share-your-project"')).toBeLessThan(
      html.indexOf('id="track-your-projects"'),
    );
    expect(html).toContain("No submissions yet");
    expect(html).toContain('href="#share-your-project"');
    expect(mocks.listUserSubmissions).toHaveBeenCalledWith(expect.anything(), {
      userId: USER_ID,
      limit: 20,
    });
  });

  it("renders tracked submission status, gates, pitch and pagination", async () => {
    mockSignedIn();
    mocks.listUserSubmissions.mockResolvedValue({
      items: [submission()],
      nextCursor: "cursor-2",
    });
    const html = await renderPage({ cursor: "abc" });

    expect(mocks.listUserSubmissions).toHaveBeenCalledWith(expect.anything(), {
      userId: USER_ID,
      limit: 20,
      cursor: "abc",
    });
    expect(html).toContain("octocat/tool");
    expect(html).toContain("Pending");
    expect(html).toContain("Check: Checked");
    expect(html).toContain("Declared maintainer");
    expect(html).toContain("Fewer than 3 open issues");
    expect(html).toContain("A detailed pitch");
    expect(html).toContain("cursor-2");
  });

  it("falls back to the first page when the track-your-projects cursor is invalid", async () => {
    mockSignedIn();
    const { InvalidCursorError } = await import("@osquest/db");
    mocks.listUserSubmissions
      .mockRejectedValueOnce(new InvalidCursorError("bad cursor"))
      .mockResolvedValueOnce({ items: [], nextCursor: null });
    const html = await renderPage({ cursor: "broken" });

    expect(mocks.listUserSubmissions).toHaveBeenCalledTimes(2);
    expect(html).toContain("That page link was invalid");
  });

  it("renders rejected and approved submission summary states", async () => {
    mockSignedIn();
    mocks.listUserSubmissions.mockResolvedValue({
      items: [
        submission({
          id: "33333333-3333-4333-8333-333333333333",
          fullName: "octocat/other",
          repoUrl: "https://github.com/octocat/other",
          projectName: "Other Tool",
          wantedSupport: "Help reviewing starter issues.",
          status: "rejected",
          decisionMessage: "Not a fit yet — add contributor docs and resubmit.",
          rejectReason: "Not a fit yet — add contributor docs and resubmit.",
        }),
        submission({
          id: "44444444-4444-4444-8444-444444444444",
          fullName: "octocat/approved",
          repoUrl: "https://github.com/octocat/approved",
          status: "approved",
        }),
      ],
      nextCursor: null,
    });
    const html = await renderPage();

    expect(html).toContain("Other Tool");
    expect(html).toContain("Rejected by a curator.");
    expect(html).toContain("Message from the curator");
    expect(html).toContain("Not a fit yet — add contributor docs and resubmit.");
    expect(html).toContain("What you want from MUGEN");
    expect(html).toContain("Help reviewing starter issues.");
    expect(html).toContain("Description");
    expect(html).toContain("Approved and listed by a curator.");
    expect(html).not.toContain("Check: Checked");
  });

  it("shows the automatic check result separately from curator messages", async () => {
    mockSignedIn();
    mocks.listUserSubmissions.mockResolvedValue({
      items: [
        submission({
          status: "auto_rejected",
          rejectReason: "No license file was found on the default branch.",
        }),
      ],
      nextCursor: null,
    });
    const html = await renderPage();

    expect(html).toContain("Automatic check result");
    expect(html).toContain("No license file was found on the default branch.");
    expect(html).toContain("Automatically rejected: No license file was found");
    expect(html).not.toContain("Message from the curator");
  });
});
