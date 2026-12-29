import type { RepoCardData } from "@/lib/data";
import { formatNumber } from "@/lib/format";
import { repoDetailHref } from "@/lib/repo-explorer";
import { GuideOctocatBox, type GuideOctocatIssue, type GuideOctocatItem } from "./GuideOctocatBox";
import { RevealWords } from "./RevealWords";

export interface HomeGuideProps {
  readonly repos: readonly RepoCardData[];
}

const WHAT_POINTS = [
  {
    title: "Every repository is reviewed by hand",
    body: "The site owner checks each project before it is listed. Nothing is scraped or added automatically.",
  },
  {
    title: "Open issues are rated for difficulty",
    body: "Each starter issue has a rating, so its difficulty tier and expected effort are visible before you commit.",
  },
  {
    title: "Claims take one click with GitHub",
    body: "Sign in when an issue fits, claim it with GitHub, and MUGEN sends you to the exact thread to begin.",
  },
  {
    title: "Merged pull requests earn EXP",
    body: "When your pull request merges and closes the claimed issue, EXP is added once to your profile and the leaderboard.",
  },
] as const;

const PICK_POINTS = [
  {
    title: "Filter by a language you know",
    body: "Choose a language you already use so setup, tests and tooling feel familiar from the first commit.",
  },
  {
    title: "Start with good first issues",
    body: "Repositories with labelled beginner issues are marked in the catalog. Those issues usually have a clearer scope.",
  },
  {
    title: "Pick a lower difficulty",
    body: "A lower rating means fewer moving parts. Leave the larger issues for a later visit once you know the codebase.",
  },
  {
    title: "Read the issue before claiming",
    body: "Check the acceptance criteria, linked pull requests and recent comments. Ask a question if something is missing.",
  },
  {
    title: "Claim, fork and open a pull request",
    body: "Claim the issue so it is linked to your account, fix it on your fork, then reference the issue from the pull request.",
  },
] as const;

const FALLBACK_ITEMS: readonly GuideOctocatItem[] = [
  {
    key: "guide-projects",
    kind: "guide",
    title: "Browse the catalog",
    body: "Explore every hand-reviewed repository and its rated starter issues.",
    meta: "Projects",
    href: "/projects",
    cta: "Open Projects",
    speech: "Start with the catalog",
  },
  {
    key: "guide-points",
    kind: "guide",
    title: "See how EXP works",
    body: "Read how issue ratings, difficulty tiers and merged-work rewards fit together.",
    meta: "Guide",
    href: "/how-points-work",
    cta: "Read the guide",
    speech: "Rules in one place",
  },
  {
    key: "guide-my-repo",
    kind: "guide",
    title: "Share your own repo",
    body: "Submit a public repository you own and let contributors find it.",
    meta: "My repo",
    href: "/my-repo",
    cta: "Share a project",
    speech: "Maintainers welcome",
  },
];

function repoIssue(repo: RepoCardData): GuideOctocatIssue | undefined {
  const issue = repo.openIssue;
  if (issue === undefined) return undefined;
  return {
    id: issue.id,
    number: issue.number,
    title: issue.title,
    rating: issue.rating,
    points: issue.points,
    href: `${repoDetailHref(repo.fullName)}#issue-${issue.id}`,
  };
}

function repoItems(repos: readonly RepoCardData[]): GuideOctocatItem[] {
  return repos.slice(0, 3).map((repo) => {
    const summary = repo.summary ?? repo.description;
    const issueLabel =
      repo.beginnerIssueCount > 0
        ? `${formatNumber(repo.beginnerIssueCount)} good first issue${repo.beginnerIssueCount === 1 ? "" : "s"}`
        : null;
    const metaParts = [
      repo.primaryLanguage ?? "Open source",
      issueLabel,
      `${formatNumber(repo.stars)} stars`,
    ].filter((part): part is string => part !== null);
    const issue = repoIssue(repo);
    const href = repoDetailHref(repo.fullName);
    return {
      key: repo.id,
      kind: "repo",
      title: `${repo.owner}/${repo.name}`,
      body: summary ?? "A hand-reviewed open-source repository listed on MUGEN.",
      meta: metaParts.join(" · "),
      href,
      cta: issue !== undefined ? "Open Issue" : "View repository",
      speech: issue !== undefined ? `Issue #${issue.number} is open` : "Hand-reviewed repository",
      ...(issue !== undefined ? { issue } : {}),
    };
  });
}

/**
 * Two editorial guide sections below the home hero. The first is full width;
 * the second shares a two-column layout with one sticky Octocat showcase that
 * recommends one of the top three popular repositories at a time as a clickable
 * card linking to its on-site repository page. An empty catalog falls back to
 * honest guide links.
 */
export function HomeGuide({ repos }: HomeGuideProps) {
  const items = repoItems(repos);
  const highlights = items.length > 0 ? items : FALLBACK_ITEMS;

  return (
    <section className="home-guide" aria-label="Getting started with MUGEN">
      <article className="guide-section guide-what" aria-labelledby="what-is-mugen">
        <p className="guide-eyebrow">The directory</p>
        <h2
          id="what-is-mugen"
          className="guide-title"
          data-reveal="guide-title"
          suppressHydrationWarning
        >
          <RevealWords text="What is" start={0} />{" "}
          <em>
            <RevealWords text="MUGEN" start={2} />
          </em>
          ?
        </h2>
        <p className="guide-subtitle" data-reveal="guide-subtitle" suppressHydrationWarning>
          <span>
            <RevealWords text="A hand-reviewed catalog of open-source" start={1} />
          </span>
          <span>
            <RevealWords text="repositories and their starter issues." start={3} />
          </span>
        </p>
        <ol className="guide-points">
          {WHAT_POINTS.map((point) => (
            <li
              key={point.title}
              className="guide-point"
              data-reveal="guide-point"
              suppressHydrationWarning
            >
              <div className="guide-point-copy">
                <h3>{point.title}</h3>
                <p>{point.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </article>

      <div className="guide-pick-layout">
        <article className="guide-section guide-pick" aria-labelledby="how-to-pick-issue">
          <p className="guide-eyebrow">Your first issue</p>
          <h2
            id="how-to-pick-issue"
            className="guide-title"
            data-reveal="guide-title"
            suppressHydrationWarning
          >
            <RevealWords text="How to pick your" start={0} />{" "}
            <em>
              <RevealWords text="first issue" start={3} />
            </em>
          </h2>
          <p className="guide-subtitle" data-reveal="guide-subtitle" suppressHydrationWarning>
            <span>
              <RevealWords text="Start with a language you know and a scope" start={2} />
            </span>
            <span>
              <RevealWords text="you can finish in one sitting." start={5} />
            </span>
          </p>
          <ol className="guide-points">
            {PICK_POINTS.map((point) => (
              <li
                key={point.title}
                className="guide-point"
                data-reveal="guide-point"
                suppressHydrationWarning
              >
                <div className="guide-point-copy">
                  <h3>{point.title}</h3>
                  <p>{point.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </article>

        <div className="guide-aside" data-reveal="guide-aside" suppressHydrationWarning>
          <GuideOctocatBox items={highlights} />
        </div>
      </div>
    </section>
  );
}
