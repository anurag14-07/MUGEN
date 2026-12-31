import Link from "next/link";
import { Pagination } from "@/components/Pagination";
import { getCatalogPage, type RepoCardData } from "@/lib/data";
import { REPOS_PAGE_SIZE, type RepoCatalogParams } from "@/lib/filters";
import { formatNumber, languageColorClass } from "@/lib/format";
import { isInvalidCursorError } from "@/lib/invalid-cursor";
import { repoDetailHref } from "@/lib/repo-explorer";

function catalogQuery(params: RepoCatalogParams): Parameters<typeof getCatalogPage>[0] {
  return {
    limit: REPOS_PAGE_SIZE,
    sort: params.sort,
    ...(params.q !== undefined ? { search: params.q } : {}),
    ...(params.language !== undefined ? { language: params.language } : {}),
    ...(params.topic !== undefined ? { topic: params.topic } : {}),
    ...(params.license !== undefined ? { license: params.license } : {}),
    ...(params.minStars !== undefined ? { minStars: params.minStars } : {}),
    ...(params.beginner ? { hasBeginnerIssues: true } : {}),
    ...(params.pushedWithinDays !== undefined ? { pushedWithinDays: params.pushedWithinDays } : {}),
    ...(params.cursor !== undefined ? { cursor: params.cursor } : {}),
  };
}

function ProjectCard({ repo, index }: Readonly<{ repo: RepoCardData; index: number }>) {
  const href = repoDetailHref(repo.fullName);
  const summary = repo.summary ?? repo.description ?? "No curated summary yet.";
  return (
    <div
      className={`project-card-reveal reveal-delay-${index % 8}`}
      data-reveal="card"
      suppressHydrationWarning
    >
      <Link className="paper-repo-card" href={href}>
        <div className="paper-repo-head">
          <span className="paper-repo-name">{repo.fullName}</span>
          <span className="paper-repo-lang">
            <span
              className={`paper-lang-dot ${languageColorClass(repo.primaryLanguage)}`}
              aria-hidden="true"
            />
            {repo.primaryLanguage ?? "Unknown"}
          </span>
        </div>

        <p className="paper-repo-summary">{summary}</p>

        {repo.topics.length > 0 ? (
          <ul className="paper-topic-row" aria-label="Topics">
            {repo.topics.slice(0, 3).map((topic) => (
              <li key={topic}>{topic}</li>
            ))}
          </ul>
        ) : null}

        <div className="paper-repo-foot">
          <span className="paper-repo-stats">
            <span>
              <span aria-hidden="true">★</span> {formatNumber(repo.stars)}
              <span className="visually-hidden"> stars</span>
            </span>
            {repo.beginnerIssueCount > 0 ? (
              <span className="paper-accent">
                {formatNumber(repo.beginnerIssueCount)} good first{" "}
                {repo.beginnerIssueCount === 1 ? "issue" : "issues"}
              </span>
            ) : repo.openIssuesCount === 0 ? (
              <span>No open issues</span>
            ) : null}
            {repo.licenseSpdx !== null ? <span>{repo.licenseSpdx}</span> : null}
          </span>
        </div>
      </Link>
    </div>
  );
}

const SKELETON_CARDS = ["one", "two", "three", "four", "five", "six"] as const;

export function ProjectsSkeleton() {
  return (
    <div aria-busy="true" aria-live="polite">
      <span className="visually-hidden">Loading projects…</span>
      <div className="paper-repo-grid" aria-hidden="true">
        {SKELETON_CARDS.map((card) => (
          <div key={card} className="project-skeleton-card">
            <span className="project-skeleton-line project-skeleton-title" />
            <span className="project-skeleton-line" />
            <span className="project-skeleton-line project-skeleton-short" />
            <span className="project-skeleton-line project-skeleton-foot" />
          </div>
        ))}
      </div>
    </div>
  );
}

export async function ProjectsResults({ params }: Readonly<{ params: RepoCatalogParams }>) {
  let page: Awaited<ReturnType<typeof getCatalogPage>>;
  try {
    page = await getCatalogPage(catalogQuery(params));
  } catch (error) {
    if (!isInvalidCursorError(error) || params.cursor === undefined) throw error;
    page = await getCatalogPage(catalogQuery({ ...params, cursor: undefined }));
  }

  if (page.items.length === 0) {
    return (
      <div className="paper-empty" data-reveal="card" suppressHydrationWarning>
        <span className="paper-empty-mark" aria-hidden="true">
          ∅
        </span>
        <h2>No projects match those filters</h2>
        <p>Try a broader keyword, remove a language or license filter, or reset everything.</p>
        <Link className="paper-btn paper-btn-primary" href="/projects">
          Clear all filters
        </Link>
      </div>
    );
  }

  const paginationParams = {
    q: params.q,
    language: params.language,
    topic: params.topic,
    license: params.license,
    minStars: params.minStars,
    beginner: params.beginner || undefined,
    pushedWithinDays: params.pushedWithinDays,
    sort: params.sort === "trending" ? undefined : params.sort,
  } as const;

  return (
    <>
      <p className="project-results-count mono" data-reveal="rise" suppressHydrationWarning>
        Showing {page.items.length} {page.items.length === 1 ? "repository" : "repositories"}
        {page.nextCursor !== null ? " · more available" : ""}
      </p>
      <div className="paper-repo-grid">
        {page.items.map((repo, index) => (
          <ProjectCard key={repo.id} repo={repo} index={index} />
        ))}
      </div>
      <Pagination
        path="/projects"
        params={paginationParams}
        nextCursor={page.nextCursor}
        hasPrevious={params.cursor !== undefined}
      />
    </>
  );
}
