import { createHash } from "node:crypto";
import { expect, type Locator, type Page, test } from "@playwright/test";

/**
 * Claim flow E2E with mocked GitHub OAuth.
 *
 * `playwright.config.ts` starts Next with `tests/mock-github-fetch.mjs`
 * preloaded, which intercepts the server-side token exchange and userinfo
 * calls. Browser navigations to github.com (authorize + final issue URL) are
 * fulfilled by the route mocks below. Requires a migrated + seeded database
 * with at least one claimable issue; the claim test skips when none exists.
 */

const MOCK_OAUTH_LOGIN = "seed-user-02";

/** Deterministic UUIDs mirroring packages/db/src/seed-ids.ts for test selection. */
function seededUuid(key: string): string {
  const hex = createHash("sha256").update(`osquest-seed:${key}`).digest("hex").slice(0, 32);
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    `4${hex.slice(13, 16)}`,
    `8${hex.slice(17, 20)}`,
    hex.slice(20, 32),
  ].join("-");
}

/**
 * Seed claims for seed-user-02 (user index 1) cover issue indexes 1, 21 and 41
 * with status `merged`. Claiming those again returns `duplicate_claim`; any
 * other open issue is claimable (re-claiming an active claim is idempotent).
 */
const FINISHED_CLAIM_ISSUES = new Set([
  seededUuid("issue:2"),
  seededUuid("issue:22"),
  seededUuid("issue:42"),
]);

async function mockGitHubBrowserRoutes(page: Page): Promise<void> {
  await page.route(
    /^https:\/\/github\.com\/(?!login\/oauth\/authorize)[^/]+\/[^/]+\/issues\/\d+$/,
    async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "text/html",
        body: "<!doctype html><html><head><title>GitHub issue (mocked)</title></head><body><p>Mock GitHub issue page</p></body></html>",
      });
    },
  );

  await page.route(/^https:\/\/github\.com\/login\/oauth\/authorize/, async (route) => {
    const url = new URL(route.request().url());
    const redirectUri = url.searchParams.get("redirect_uri");
    const state = url.searchParams.get("state");
    if (redirectUri === null) {
      await route.abort();
      return;
    }
    const callback = new URL(redirectUri);
    callback.searchParams.set("code", "e2e-mock-code");
    if (state !== null) callback.searchParams.set("state", state);
    await route.fulfill({ status: 302, headers: { location: callback.toString() } });
  });
}

test("signed-out Assign issue goes through login, records the claim, then redirects to GitHub", async ({
  page,
}) => {
  await mockGitHubBrowserRoutes(page);
  await page.goto("/issues");

  const triggers = page.locator(".issue-row-open");
  const triggerCount = await triggers.count();
  if (triggerCount === 0) {
    test.skip(true, "No claimable issue with points in the seeded database.");
    return;
  }

  // Pick an issue without a seeded merged/rejected claim for this identity so
  // the test stays repeatable across runs against the same dev database. The
  // claim CTA lives in each issue's detail dialog, so open cards one at a time.
  let workLink: Locator | null = null;
  let href: string | null = null;
  for (let index = 0; index < triggerCount; index += 1) {
    await triggers.nth(index).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    const candidate = dialog.locator('a[data-testid="work-on"]');
    if ((await candidate.count()) > 0) {
      const candidateHref = await candidate.getAttribute("href");
      const candidateIssueId = candidateHref
        ? new URL(candidateHref, "http://127.0.0.1").searchParams.get("issue")
        : null;
      if (candidateIssueId !== null && !FINISHED_CLAIM_ISSUES.has(candidateIssueId)) {
        workLink = candidate;
        href = candidateHref;
        break;
      }
    }
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  }
  if (workLink === null || href === null) {
    test.skip(true, "No repeatable claimable issue on the first issues page.");
    return;
  }

  expect(href).toMatch(/^\/api\/claims\/start\?issue=[0-9a-f-]{36}$/);

  // Signed-out click starts GitHub OAuth immediately (via /login auto-start),
  // preserving intent in the validated callbackUrl. The mocked authorize ->
  // Auth.js callback -> /api/claims/start?issue=<id> chain lands on the issue.
  await workLink.click();
  await expect(page).toHaveURL(/^https:\/\/github\.com\/[^/]+\/[^/]+\/issues\/\d+$/);
  const finalUrl = new URL(page.url());
  expect(finalUrl.pathname).toMatch(/^\/[^/]+\/[^/]+\/issues\/[1-9][0-9]*$/);

  // The claim was committed before the redirect: it appears on /dashboard with frozen points.
  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { name: "Dashboard", exact: true })).toBeVisible();
  await expect(page.getByText(`Signed in as ${MOCK_OAUTH_LOGIN}`)).toBeVisible();
  const claimCard = page
    .locator(".claim-card")
    .filter({ hasText: finalUrl.pathname.split("/").pop() as string })
    .first();
  await expect(claimCard).toBeVisible();
  await expect(claimCard).toContainText("frozen at claim");
  await expect(claimCard).toContainText("Active");
});

test("open redirect attempts through callbackUrl are rejected", async ({ page }) => {
  await mockGitHubBrowserRoutes(page);
  const attempts = [
    "https://evil.example/steal",
    "//evil.example/steal",
    "///evil.example/steal",
    "/\\evil.example",
    "/%2f%2fevil.example",
    "javascript:alert(1)",
  ];
  for (const attempt of attempts) {
    await page.goto(`/login?callbackUrl=${encodeURIComponent(attempt)}`);
    await expect(page).toHaveURL(/^https?:\/\/[^/]+\/dashboard$/);
  }

  await page.goto(`/login?callbackUrl=${encodeURIComponent("/dashboard?status=active")}`);
  await expect(page).toHaveURL(/\/dashboard\?status=active$/);
});
