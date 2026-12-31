import type { Metadata } from "next";
import Link from "next/link";
import { RevealWords } from "@/components/RevealWords";
import { pageMetadata } from "@/lib/metadata";
import { SYNCED_OPEN_ISSUES_LIMIT } from "@/lib/sync";

export const metadata: Metadata = pageMetadata({
  title: "How EXP works",
  description:
    "A plain-English guide to issue ratings, claiming issues, how EXP is earned from merged pull requests, reversals, and milestones.",
  path: "/how-points-work",
});

const MILESTONES = [
  { exp: 50, name: "Awakened" },
  { exp: 200, name: "Kindled" },
  { exp: 500, name: "Blazing" },
  { exp: 1000, name: "Radiant" },
  { exp: 2000, name: "Brilliant" },
  { exp: 4000, name: "Luminary" },
  { exp: 7500, name: "Starforged" },
  { exp: 12000, name: "Celestial" },
  { exp: 20000, name: "Legend" },
] as const;

export default function HowPointsWorkPage() {
  return (
    <div className="shell prose">
      <h1 data-reveal="words" suppressHydrationWarning>
        <RevealWords text="How EXP works" />
      </h1>
      <p className="lede" data-reveal="words" suppressHydrationWarning>
        <RevealWords text="EXP is a simple record of merged open-source work on MUGEN. Here is the whole system in plain English." />
      </p>

      <h2 data-reveal="rise" suppressHydrationWarning>
        Issue ratings
      </h2>
      <p data-reveal="rise" suppressHydrationWarning>
        Every open issue on MUGEN has a rating from <strong>500 to 2500</strong> in steps of 10. A
        higher rating means the issue is likely to need more time or context. Ratings come from the
        issue&apos;s labels (for example <em>good first issue</em> or <em>security</em>), how
        detailed the description is, recent activity, and a quick review by the MUGEN team.
      </p>
      <p data-reveal="rise" suppressHydrationWarning>
        EXP is one tenth of the rating: a 600-rated issue is worth 60 EXP, a 1200-rated issue is
        worth 120 EXP, and a 2000-rated issue is worth 200 EXP.
      </p>
      <p data-reveal="rise" suppressHydrationWarning>
        When you claim an issue, its rating and EXP are <strong>locked in for your claim</strong>.
        If labels, comments, or the rating change later, your claim keeps the EXP it started with.
      </p>

      <h2 data-reveal="rise" suppressHydrationWarning>
        Claiming an issue
      </h2>
      <ol data-reveal="rise" suppressHydrationWarning>
        <li>
          Open an issue card and choose <strong>Assign issue</strong>. If you are not signed in,
          MUGEN asks you to sign in with GitHub using the minimum <code>read:user</code> scope.
        </li>
        <li>
          MUGEN records the claim on its side and sends you to the issue on GitHub, where you can
          comment and start working.
        </li>
        <li>
          Claims are personal to your account. You can hold up to <strong>5 active claims</strong>{" "}
          at a time, and a claim expires after <strong>30 days</strong> if no pull request is linked
          to it. Several people may claim the same issue; a claim does not reserve it.
        </li>
      </ol>
      <p data-reveal="rise" suppressHydrationWarning>
        Open a pull request that closes the issue with GitHub keywords such as <code>Fixes</code> or{" "}
        <code>Closes</code>. MUGEN checks your public merged pull requests in the background and
        adds EXP when a qualifying pull request is merged.
      </p>

      <h2 data-reveal="rise" suppressHydrationWarning>
        Earning EXP from a merged pull request
      </h2>
      <p data-reveal="rise" suppressHydrationWarning>
        A pull request earns EXP for your claim when it is merged, was opened by you after you
        claimed the issue, belongs to the same repository, and closes the claimed issue. The
        starting award is the frozen EXP on your claim.
      </p>
      <ul data-reveal="rise" suppressHydrationWarning>
        <li>
          <strong>Tests add 20%.</strong> If the pull request touches test files, the award is
          multiplied by 1.2 and rounded down.
        </li>
        <li>
          <strong>Tiny changes are capped.</strong> A pull request with fewer than 5 changed lines
          (additions plus deletions) is capped at 40 EXP, and any tests bonus is applied after that
          cap.
        </li>
        <li>
          <strong>Monthly cap.</strong> Each contributor can earn up to 1200 EXP per repository in a
          calendar month. Awards that would exceed the cap are reduced to the remaining room.
        </li>
      </ul>
      <p data-reveal="rise" suppressHydrationWarning>
        Some pull requests do not earn EXP: pull requests authored, merged, or self-merged by the
        repository owner or a listed maintainer; repositories younger than 14 days or with fewer
        than 10 stars; and repositories whose listing is not eligible for EXP (noted on the
        repository page).
      </p>

      <h2 data-reveal="rise" suppressHydrationWarning>
        Reversals and fair play
      </h2>
      <p data-reveal="rise" suppressHydrationWarning>
        EXP lives in an append-only ledger. If an awarded pull request is later reverted or
        force-closed, or its closing issue is reopened, MUGEN adds a new negative entry to reverse
        the award. Earlier ledger entries are never edited or deleted. For 60 days after a merge,
        MUGEN keeps re-checking those merged pull requests so reversals are caught.
      </p>
      <p data-reveal="rise" suppressHydrationWarning>
        EXP has no monetary value and cannot be redeemed. Attempts to farm EXP by merging trivial or
        reciprocal pull requests may be flagged for review, and suspicious awards can be reversed.
      </p>

      <h2 data-reveal="rise" suppressHydrationWarning>
        Milestones and leaderboard
      </h2>
      <p data-reveal="rise" suppressHydrationWarning>
        Your profile total is the sum of your EXP ledger. As your total grows, you unlock milestones
        and decorations such as badges and profile frames; earned decorations stay even if a later
        reversal lowers your total.
      </p>
      <div className="leaderboard-table-wrap" data-reveal="rise" suppressHydrationWarning>
        <table className="leaderboard-table">
          <caption className="visually-hidden">EXP milestones</caption>
          <thead>
            <tr>
              <th scope="col">EXP</th>
              <th scope="col">Milestone</th>
            </tr>
          </thead>
          <tbody>
            {MILESTONES.map((milestone) => (
              <tr key={milestone.name}>
                <td className="mono">{milestone.exp.toLocaleString("en")}</td>
                <td>{milestone.name}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p data-reveal="rise" suppressHydrationWarning>
        The <Link href="/leaderboard">leaderboard</Link> ranks contributors by EXP from merged pull
        requests, with all-time, monthly, and per-language views. Ties are broken by who reached the
        score first, then by GitHub login.
      </p>

      <h2 data-reveal="rise" suppressHydrationWarning>
        What MUGEN syncs from GitHub
      </h2>
      <p data-reveal="rise" suppressHydrationWarning>
        Repository facts and issues are cached from GitHub in the background; GitHub is always the
        canonical source. To keep the site fast, MUGEN syncs up to the{" "}
        {SYNCED_OPEN_ISSUES_LIMIT.toLocaleString("en-US")} most recently updated open issues per
        repository, and a repository may show fewer issues while its first sync is still running.
        Every repository page links to GitHub for its full issue list.
      </p>

      <h2 data-reveal="rise" suppressHydrationWarning>
        Questions and updates
      </h2>
      <p data-reveal="rise" suppressHydrationWarning>
        EXP awards, claim updates, and curator decisions arrive as in-app notifications, which open
        from the avatar in the header. For how your data is handled, see the{" "}
        <Link href="/privacy">Privacy policy</Link> and <Link href="/terms">Terms of use</Link>.
      </p>
    </div>
  );
}
