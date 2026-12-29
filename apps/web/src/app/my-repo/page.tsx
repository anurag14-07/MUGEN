import {
  InvalidCursorError,
  listUserSubmissions,
  type Page,
  type SubmissionRecord,
} from "@osquest/db";
import type { Metadata } from "next";
import Link from "next/link";
import { z } from "zod";
import { signInWithGitHub, signOutOfOsQuest } from "@/app/login/actions";
import { Pagination } from "@/components/Pagination";
import { RevealWords } from "@/components/RevealWords";
import { SubmissionForm } from "@/components/SubmissionForm";
import { getClaimActor } from "@/lib/claim-auth";
import { getDb } from "@/lib/db";
import type { SearchParamsInput } from "@/lib/filters";
import { pageTitle } from "@/lib/site";
import {
  formatUtcDateTime,
  SUBMISSION_CHECK_LABELS,
  SUBMISSION_STATUS_LABELS,
  submissionStatusSummary,
  truncateText,
} from "@/lib/submission-display";

export const metadata: Metadata = {
  title: pageTitle("My repo"),
  description:
    "Share your own open-source project with MUGEN: list a repository, surface starter issues, and give contributors a clear way to earn EXP.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

const SUBMISSIONS_PAGE_SIZE = 20;

const mySubmissionsParamsSchema = z.object({
  cursor: z.string().trim().min(1).max(4096).optional().catch(undefined),
});

function firstValue(input: SearchParamsInput, key: string): string | undefined {
  const value = input[key];
  return Array.isArray(value) ? value[0] : value;
}

function parseCursorParams(input: SearchParamsInput): string | undefined {
  const value = firstValue(input, "cursor");
  const parsed = mySubmissionsParamsSchema.parse(value !== undefined ? { cursor: value } : {});
  return parsed.cursor;
}

interface UserSubmissionsLoadResult {
  readonly page: Page<SubmissionRecord>;
  readonly invalidCursor: boolean;
}

async function loadUserSubmissions(
  userId: string,
  cursor: string | undefined,
): Promise<UserSubmissionsLoadResult> {
  const db = getDb();
  const baseInput = { userId, limit: SUBMISSIONS_PAGE_SIZE };
  try {
    return {
      page: await listUserSubmissions(db, {
        ...baseInput,
        ...(cursor !== undefined ? { cursor } : {}),
      }),
      invalidCursor: false,
    };
  } catch (error) {
    const isInvalidCursor =
      error instanceof InvalidCursorError ||
      (error instanceof Error && error.name === "InvalidCursorError");
    if (!isInvalidCursor) throw error;
    return { page: await listUserSubmissions(db, baseInput), invalidCursor: true };
  }
}

function SubmissionCard({ submission }: Readonly<{ submission: SubmissionRecord }>) {
  const headingId = `submission-${submission.id}-heading`;
  const displayName = submission.projectName ?? submission.fullName;
  const curatorMessage =
    submission.decisionMessage !== null && submission.status !== "pending"
      ? submission.decisionMessage
      : null;
  const showRejectReason =
    submission.rejectReason !== null &&
    submission.rejectReason !== curatorMessage &&
    (submission.status === "auto_rejected" || submission.status === "rejected");
  return (
    <article className="admin-card" aria-labelledby={headingId}>
      <div className="admin-card-header">
        <h2 id={headingId}>
          <a
            href={submission.repoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="admin-card-title-link"
          >
            {displayName}
            <span aria-hidden="true"> ↗</span>
          </a>
        </h2>
        <span className="claim-status-chip" data-submission-status={submission.status}>
          {SUBMISSION_STATUS_LABELS[submission.status]}
        </span>
      </div>

      {submission.projectName !== null ? (
        <p className="admin-hint mono">{submission.fullName}</p>
      ) : null}

      <ul className="chip-row admin-chips" aria-label="Submission status">
        <li className="chip">Submitted {formatUtcDateTime(submission.createdAt)}</li>
        {submission.status === "pending" ? (
          <li className="chip">Check: {SUBMISSION_CHECK_LABELS[submission.checkState]}</li>
        ) : null}
        {submission.submitterDeclaredMaintainer ? (
          <li className="chip">Declared maintainer</li>
        ) : null}
      </ul>

      <p className="submission-summary">{submissionStatusSummary(submission)}</p>

      {curatorMessage !== null ? (
        <section className="admin-card-section" aria-label="Curator message">
          <h3>Message from the curator</h3>
          <p className="submission-pitch">{curatorMessage}</p>
        </section>
      ) : null}
      {showRejectReason ? (
        <section
          className="admin-card-section"
          aria-label={
            submission.status === "auto_rejected" ? "Automatic check result" : "Curator message"
          }
        >
          <h3>
            {submission.status === "auto_rejected"
              ? "Automatic check result"
              : "Message from the curator"}
          </h3>
          <p className="submission-pitch">{submission.rejectReason}</p>
        </section>
      ) : null}

      {submission.wantedSupport !== null ? (
        <section className="admin-card-section" aria-label="What you want from MUGEN">
          <h3>What you want from MUGEN</h3>
          <p className="submission-pitch">{submission.wantedSupport}</p>
        </section>
      ) : null}

      <section className="admin-card-section" aria-label="Description">
        <h3>Description</h3>
        <p className="submission-pitch">{submission.pitch}</p>
      </section>

      {submission.gates.length > 0 ? (
        <section className="admin-card-section" aria-label="Automated repository signals">
          <h3>Automated repository signals (advisory)</h3>
          <ul className="gate-list">
            {submission.gates.map((gate) => (
              <li key={gate.gate} data-passed={gate.passed}>
                <span className="mono">{gate.gate}</span>: {gate.passed ? "pass" : "warning"} —{" "}
                {gate.passed ? "Passed." : truncateText(gate.message, 300)}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </article>
  );
}

const SHARE_STEPS = [
  {
    title: "Sign in with GitHub",
    body: "We match the repository link against your GitHub username, so you can only submit repositories you own.",
  },
  {
    title: "Paste your GitHub link",
    body: "Use the format https://github.com/owner/repo. Repository owners and organizations are checked instantly without a GitHub call.",
  },
  {
    title: "Describe the project",
    body: "Write a short description: what it does, who it is for, and how newcomers can start contributing.",
  },
  {
    title: "Tell us what you want",
    body: "Ask for what MUGEN can realistically help with — more contributors, issue triage, documentation, or visibility for good first issues.",
  },
] as const;

const SUPPORT_POINTS = [
  "A hand-reviewed listing in the public Projects explorer and searchable repository catalog.",
  "Open issues rated for difficulty and surfaced to contributors looking for their next pull request.",
  "EXP rewards for contributors when their merged pull request closes an issue you share.",
  "Beginner-friendly filtering by language, topic, and good first issues.",
  "In-app notifications for decisions and updates, with every decision recorded in the database.",
] as const;

function GitHubMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" className="my-repo-login-github">
      <path
        fill="currentColor"
        d="M12 1.27a11 11 0 0 0-3.48 21.46c.55.09.73-.28.73-.55v-1.84c-3.03.64-3.67-1.46-3.67-1.46-.55-1.29-1.28-1.65-1.28-1.65-.92-.65.1-.65.1-.65 1.1 0 1.73 1.1 1.73 1.1.92 1.65 2.57 1.2 3.21.92a2.16 2.16 0 0 1 .64-1.47c-2.47-.27-5.04-1.19-5.04-5.5 0-1.1.46-2.1 1.2-2.84a3.76 3.76 0 0 1 0-2.93s.91-.28 3.11 1.1a10.7 10.7 0 0 1 5.5 0c2.1-1.38 3.02-1.1 3.02-1.1a3.76 3.76 0 0 1 0 2.93c.83.74 1.2 1.74 1.2 2.94 0 4.21-2.57 5.13-5.04 5.4.45.37.82.92.82 2.02v3.03c0 .27.18.64.73.55A11 11 0 0 0 12 1.27"
      />
    </svg>
  );
}

export default async function MyRepoPage({
  searchParams,
}: Readonly<{ searchParams: Promise<SearchParamsInput> }>) {
  const access = await getClaimActor();
  const actor = access.kind === "authenticated" ? access.actor : null;
  const cursor = parseCursorParams(await searchParams);
  const submissions = actor !== null ? await loadUserSubmissions(actor.id, cursor) : null;

  return (
    <div className="shell my-repo-page">
      <div className="admin-heading my-repo-heading">
        <div>
          <p className="eyebrow" data-reveal="rise" suppressHydrationWarning>
            My repo
          </p>
          <h1 data-reveal="words" suppressHydrationWarning>
            <RevealWords text="Share your own project" />
          </h1>
          <p className="lede" data-reveal="words" suppressHydrationWarning>
            <RevealWords text="Bring your open-source repository to MUGEN. Submit it once; we verify it exists, a curator reviews the fit, and every update arrives in your in-app inbox." />
          </p>
        </div>
        {actor !== null ? (
          <form
            action={signOutOfOsQuest}
            className="admin-session"
            data-reveal="rise"
            suppressHydrationWarning
          >
            <span className="mono">Signed in as {actor.login}</span>
            <button type="submit" className="btn btn-ghost">
              Sign out
            </button>
          </form>
        ) : null}
      </div>

      <section className="my-repo-help" aria-labelledby="my-repo-help-heading">
        <p className="eyebrow" data-reveal="rise" suppressHydrationWarning>
          What you get
        </p>
        <h2 id="my-repo-help-heading" data-reveal="rise" suppressHydrationWarning>
          How MUGEN can help your project
        </h2>
        <ul className="my-repo-benefits">
          {SUPPORT_POINTS.map((point, index) => (
            <li
              key={point}
              className={`reveal-delay-${index % 8}`}
              data-reveal="rise"
              suppressHydrationWarning
            >
              {point}
            </li>
          ))}
        </ul>
      </section>

      <div className="my-repo-grid">
        <section className="my-repo-steps-section" aria-labelledby="my-repo-steps-heading">
          <p className="eyebrow" data-reveal="rise" suppressHydrationWarning>
            How it works
          </p>
          <h2 id="my-repo-steps-heading" data-reveal="rise" suppressHydrationWarning>
            How to share your own project
          </h2>
          <ol className="my-repo-steps">
            {SHARE_STEPS.map((step, index) => (
              <li
                key={step.title}
                className={`reveal-delay-${index % 8}`}
                data-reveal="rise"
                suppressHydrationWarning
              >
                <h3>{step.title}</h3>
                <p>{step.body}</p>
              </li>
            ))}
          </ol>
        </section>

        {actor === null ? (
          access.kind === "banned" ? (
            <section
              className="my-repo-form-panel my-repo-state-panel my-repo-panel"
              aria-labelledby="my-repo-banned-heading"
            >
              <p className="eyebrow" data-reveal="rise" suppressHydrationWarning>
                Account restricted
              </p>
              <h2 id="my-repo-banned-heading" data-reveal="rise" suppressHydrationWarning>
                Submissions are unavailable for this account.
              </h2>
              <div className="notice">
                This account cannot submit repositories. If you believe this is a mistake, contact
                the site owner.
              </div>
              <form
                action={signOutOfOsQuest}
                className="my-repo-state-action"
                data-reveal="rise"
                suppressHydrationWarning
              >
                <button type="submit" className="btn">
                  Sign out
                </button>
              </form>
            </section>
          ) : (
            <section
              className="my-repo-form-panel my-repo-login-panel enchant-panel my-repo-panel"
              aria-labelledby="my-repo-login-heading"
            >
              <p className="eyebrow" data-reveal="rise" suppressHydrationWarning>
                SUBMIT A PROJECT
              </p>
              <h2 id="my-repo-login-heading" data-reveal="rise" suppressHydrationWarning>
                Log in to share your repository
              </h2>
              <p className="my-repo-login-copy" data-reveal="rise" suppressHydrationWarning>
                Sign in with GitHub to submit an open-source project you own. We use your GitHub
                username only to confirm repository ownership and keep you posted on the review.
              </p>
              <form
                action={signInWithGitHub}
                className="my-repo-login-form"
                data-reveal="rise"
                suppressHydrationWarning
              >
                <input type="hidden" name="callbackUrl" value="/my-repo" />
                <button type="submit" className="my-repo-login-btn">
                  <GitHubMark />
                  <span>Log in with GitHub</span>
                </button>
              </form>
              <p className="my-repo-login-note" data-reveal="rise" suppressHydrationWarning>
                Read the steps on the left first — you only need to log in when you are ready to
                send your project.
              </p>
            </section>
          )
        ) : (
          <section
            id="share-your-project"
            className="my-repo-form-panel my-repo-share-panel my-repo-panel"
            aria-labelledby="my-repo-form-heading"
          >
            <p className="eyebrow" data-reveal="rise" suppressHydrationWarning>
              Submission form
            </p>
            <h2 id="my-repo-form-heading" data-reveal="rise" suppressHydrationWarning>
              Tell us about your repository
            </h2>
            <p className="my-repo-form-lede" data-reveal="rise" suppressHydrationWarning>
              All three fields are required. Your GitHub link must point to a public repository
              owned by <strong>@{actor.login}</strong>.
            </p>
            <SubmissionForm submitterLogin={actor.login} />
          </section>
        )}
      </div>

      {actor !== null && submissions !== null ? (
        <section
          id="track-your-projects"
          className="my-repo-track"
          aria-labelledby="track-your-projects-heading"
        >
          <div className="admin-heading my-repo-track-heading">
            <div>
              <p className="eyebrow" data-reveal="rise" suppressHydrationWarning>
                My repo
              </p>
              <h2 id="track-your-projects-heading" data-reveal="words" suppressHydrationWarning>
                <RevealWords text="Track your projects" />
              </h2>
              <p className="lede" data-reveal="rise" suppressHydrationWarning>
                Track every repository you have shared, from queued checks through the curator’s
                decision. Curator messages also arrive in your in-app inbox.
              </p>
            </div>
          </div>

          {submissions.invalidCursor ? (
            <p className="notice" role="status">
              That page link was invalid, so the first page of your submissions is shown.
            </p>
          ) : null}

          {submissions.page.items.length === 0 ? (
            <div className="empty-state" data-reveal="card" suppressHydrationWarning>
              <h2>No submissions yet</h2>
              <p>Own a welcoming open-source repository? Share it for review.</p>
              <Link className="btn" href="#share-your-project">
                Share a repository
              </Link>
            </div>
          ) : (
            <>
              <ul className="admin-list">
                {submissions.page.items.map((submission, index) => (
                  <li
                    key={submission.id}
                    className={`reveal-delay-${index % 8}`}
                    data-reveal="card"
                    suppressHydrationWarning
                  >
                    <SubmissionCard submission={submission} />
                  </li>
                ))}
              </ul>
              <Pagination path="/my-repo" params={{}} nextCursor={submissions.page.nextCursor} />
            </>
          )}
        </section>
      ) : null}
    </div>
  );
}
