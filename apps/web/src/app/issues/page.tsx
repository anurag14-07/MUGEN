import { MIN_REPO_AGE_DAYS, MIN_REPO_STARS, RATING_RANGES } from "@osquest/core";
import type { Metadata } from "next";
import Link from "next/link";
import { FilterForm } from "@/components/FilterForm";
import { IssueRow } from "@/components/IssueRow";
import { Pagination } from "@/components/Pagination";
import { RevealWords } from "@/components/RevealWords";
import { getFacets, getIssuesExplorer } from "@/lib/data";
import {
  ISSUES_PAGE_SIZE,
  type IssuesExplorerParams,
  parseIssuesExplorerParams,
  ratingRangeBounds,
  type SearchParamsInput,
} from "@/lib/filters";
import { repoAgeDays } from "@/lib/format";
import { isInvalidCursorError } from "@/lib/invalid-cursor";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = pageMetadata({
  title: "Issues",
  description:
    "Browse open issues across hand-curated repositories. Filter by rating band, language, label and EXP.",
  path: "/issues",
});

type IssuesPage = Awaited<ReturnType<typeof getIssuesExplorer>>;

interface RatingBounds {
  readonly minRating?: number;
  readonly maxRating?: number;
}

function issuesQuery(
  params: IssuesExplorerParams,
  bounds: RatingBounds,
  cursor: string | undefined,
): Parameters<typeof getIssuesExplorer>[0] {
  return {
    state: "open",
    limit: ISSUES_PAGE_SIZE,
    sort: params.sort,
    ...(bounds.minRating !== undefined ? { minRating: bounds.minRating } : {}),
    ...(bounds.maxRating !== undefined ? { maxRating: bounds.maxRating } : {}),
    ...(params.language !== undefined ? { language: params.language } : {}),
    ...(params.label !== undefined ? { label: params.label } : {}),
    ...(cursor !== undefined ? { cursor } : {}),
  };
}

async function loadIssues(
  params: IssuesExplorerParams,
  bounds: RatingBounds,
): Promise<{ readonly page: IssuesPage; readonly invalidCursor: boolean }> {
  try {
    return {
      page: await getIssuesExplorer(issuesQuery(params, bounds, params.cursor)),
      invalidCursor: false,
    };
  } catch (error) {
    if (!isInvalidCursorError(error) || params.cursor === undefined) throw error;
    return {
      page: await getIssuesExplorer(issuesQuery(params, bounds, undefined)),
      invalidCursor: true,
    };
  }
}

// Queries (2): listIssues(filters, limit 30) + facet languages.
export default async function IssuesPage({
  searchParams,
}: Readonly<{ searchParams: Promise<SearchParamsInput> }>) {
  const params = parseIssuesExplorerParams(await searchParams);
  const bounds = ratingRangeBounds(params.rating);
  const [loaded, facets] = await Promise.all([loadIssues(params, bounds), getFacets()]);
  const { page, invalidCursor } = loaded;
  const hasActiveFilters =
    params.rating !== undefined ||
    params.language !== undefined ||
    params.label !== undefined ||
    params.sort !== "updated";

  return (
    <div className="shell">
      <h1 data-reveal="words" suppressHydrationWarning>
        <RevealWords text="Issue explorer" />
      </h1>
      <p className="lede" data-reveal="words" suppressHydrationWarning>
        <RevealWords text="Not sure which project fits? Start from the issue: filter by rating band, language, or label and see the EXP a merged fix would earn." />
      </p>

      <FilterForm action="/issues">
        <label className="filter-field">
          Rating
          <select name="rating" defaultValue={params.rating ?? ""}>
            <option value="">Any</option>
            {RATING_RANGES.map((range) => (
              <option key={range.key} value={range.key}>
                {range.label}
              </option>
            ))}
          </select>
        </label>
        <label className="filter-field">
          Language
          <select name="language" defaultValue={params.language ?? ""}>
            <option value="">Any language</option>
            {facets.languages.map((language) => (
              <option key={language} value={language}>
                {language}
              </option>
            ))}
          </select>
        </label>
        <label className="filter-field">
          Label
          <input
            type="search"
            name="label"
            defaultValue={params.label ?? ""}
            placeholder="e.g. good first issue"
          />
        </label>
        <label className="filter-field">
          Sort
          <select name="sort" defaultValue={params.sort}>
            <option value="updated">Recently updated</option>
            <option value="newest">Newest first</option>
            <option value="discussed">Most discussed</option>
            <option value="rating">Highest rating</option>
          </select>
        </label>
      </FilterForm>

      <h2 id="issues-results-heading" className="visually-hidden">
        Open issues
      </h2>

      {invalidCursor ? (
        <div className="notice" role="status">
          That page link was no longer valid, so we started from the top of the issue explorer.
        </div>
      ) : null}

      {page.items.length === 0 ? (
        <div className="empty-state" data-reveal="card" suppressHydrationWarning>
          {hasActiveFilters ? (
            <>
              <h2>No issues match those filters</h2>
              <p>Try a wider rating band or a different label.</p>
              <p>
                <Link href="/issues">Clear all filters</Link>
              </p>
            </>
          ) : (
            <>
              <h2>No open issues yet</h2>
              <p>
                Open issues appear here as curated repositories sync from GitHub.{" "}
                <Link href="/projects">Browse projects</Link>.
              </p>
            </>
          )}
        </div>
      ) : (
        <>
          <ul className="issue-list" aria-labelledby="issues-results-heading">
            {page.items.map((issue, index) => {
              const eligible =
                repoAgeDays(issue.repoGithubCreatedAt) >= MIN_REPO_AGE_DAYS &&
                issue.repoStars >= MIN_REPO_STARS;
              return (
                <li
                  key={issue.id}
                  className={`reveal-delay-${index % 8}`}
                  data-reveal="card"
                  suppressHydrationWarning
                >
                  <IssueRow issue={issue} showRepo pointsEligible={eligible} />
                </li>
              );
            })}
          </ul>
          <Pagination
            path="/issues"
            params={{
              rating: params.rating,
              language: params.language,
              label: params.label,
              sort: params.sort === "updated" ? undefined : params.sort,
            }}
            nextCursor={page.nextCursor}
          />
        </>
      )}
    </div>
  );
}
