import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({
  default: (props: { href: string; children?: ReactNode; [key: string]: unknown }) => {
    const { href, children, ...rest } = props;
    return createElement("a", { href, ...rest }, children);
  },
}));

import { GUIDE_CYCLE_MS, GuideOctocatBox, type GuideOctocatItem } from "./GuideOctocatBox";

const ITEMS: readonly GuideOctocatItem[] = [
  {
    key: "repo-1",
    kind: "repo",
    title: "acme/widget",
    body: "Curated widget summary",
    meta: "TypeScript · 3 good first issues · 420 stars",
    href: "/repos/acme/widget",
    cta: "Open Issue",
    speech: "Issue #17 is open",
    issue: {
      id: "issue-42",
      number: 17,
      title: "Fix the parser panic on empty input",
      rating: 2,
      points: 50,
      href: "/repos/acme/widget#issue-issue-42",
    },
  },
  {
    key: "repo-2",
    kind: "repo",
    title: "acme/gadget",
    body: "Another curated repository",
    meta: "Rust · 900 stars",
    href: "/repos/acme/gadget",
    cta: "View repository",
    speech: "Hand-reviewed repository",
  },
  {
    key: "repo-3",
    kind: "repo",
    title: "acme/rocket",
    body: "A third popular repository",
    meta: "Go · 120 stars",
    href: "/repos/acme/rocket",
    cta: "View repository",
    speech: "Hand-reviewed repository",
  },
];

function clean(html: string): string {
  return html.replace(/<!-- -->/g, "");
}

function render(items: readonly GuideOctocatItem[] = ITEMS): string {
  return clean(renderToStaticMarkup(createElement(GuideOctocatBox, { items })));
}

describe("GuideOctocatBox", () => {
  it("uses a four-second cycle matching the progress bar animation", () => {
    expect(GUIDE_CYCLE_MS).toBe(4000);
  });

  it("renders the CSP-safe Octocat companion box with telemetry, orbital rings and badges", () => {
    const html = render();

    expect(html).toContain('class="guide-octocat"');
    expect(html).toContain('class="guide-octocat-bar"');
    expect(html).toContain('class="guide-speech-pill mono"');
    expect(html).toContain("Issue #17 is open");
    expect(html).toContain('class="guide-gaze-readout mono"');
    expect(html).toContain("GAZE: RIGHT (-21°)");

    // Stage with pulse rings, breathing halo, dual orbital rings and the logo.
    expect(html).toContain('class="guide-octocat-stage"');
    expect(html).toContain('aria-label="Send a pulse to the Octocat"');
    expect(html.match(/class="guide-pulse-ring/g)?.length).toBe(2);
    expect(html).toContain('class="guide-octocat-halo"');
    expect(html).toContain("guide-orbit-svg guide-orbit-outer");
    expect(html).toContain("guide-orbit-svg guide-orbit-inner");
    expect(html.match(/class="guide-orbit-node guide-orbit-node-/g)?.length).toBe(3);
    expect(html.match(/class="guide-orbit-arc guide-orbit-arc-/g)?.length).toBe(2);
    expect(html.match(/class="guide-orbit-muted"/g)?.length).toBe(2);
    expect(html).toContain('class="guide-octocat-cat"');
    expect(html).toContain('class="guide-octocat-logo"');
    expect(html).toContain('class="guide-octocat-logo-bg"');
    expect(html).toContain('class="guide-octocat-logo-mark"');
    expect(html).toContain('role="img"');
    expect(html).toContain(
      'aria-label="Interactive GitHub Octocat logo turning toward your cursor"',
    );

    // Three floating badges.
    expect(html).toContain("guide-badge guide-badge-pr");
    expect(html).toContain("guide-badge guide-badge-push");
    expect(html).toContain("guide-badge guide-badge-sync");
    expect(html).toContain("PR ready");
    expect(html).toContain("git push");
    expect(html).toContain("★ sync");
    expect(html).toContain('class="guide-badge-dot"');

    // No scripts or inline styles; only local inline SVG.
    expect(html).not.toContain("<script");
    expect(html).not.toContain('style="');
    expect(html).not.toContain("<img");
    expect(html).not.toContain("http://");
    expect(html).not.toContain("https://");
  });

  it("shows one popular repository at a time as a clickable card to its on-site repo page", () => {
    const html = render();

    expect(html).toContain('class="guide-stage-issue guide-recs"');
    expect(html).toContain("Popular repositories");
    expect(html.match(/class="guide-rec(?:"| )/g)?.length).toBe(1);
    expect(html.match(/class="guide-rec is-active"/g)?.length).toBe(1);
    expect(html).toContain('href="/repos/acme/widget"');
    expect(html).toContain("#17 · Fix the parser panic on empty input");
    expect(html).not.toContain("acme/gadget");
    expect(html).not.toContain("acme/rocket");
    expect(html).not.toContain("#issue-");
    expect(html).not.toContain('href="https://github.com');
    // Old panel-only facts are not rendered in the compact companion footer.
    expect(html).not.toContain("rating 2 · 50 EXP");
    expect(html).not.toContain("01 / 03");
  });

  it("falls back honestly when a repository has no rated open issue", () => {
    const html = render(ITEMS.filter((item) => item.key === "repo-2"));

    expect(html).toContain("acme/gadget");
    expect(html).toContain("Rust · 900 stars");
    expect(html).toContain("Hand-reviewed repository");
    expect(html).toContain('href="/repos/acme/gadget"');
    expect(html).not.toContain("· #");
    expect(html).not.toContain("Open Issue");
  });

  it("renders previous and next controls plus the progress bar", () => {
    const html = render();

    expect(html).toContain('aria-label="Previous repository"');
    expect(html).toContain('aria-label="Next repository"');
    expect(html).toContain('class="guide-stage-progress"');
    expect(html).toContain("guide-stage-progress-fill");
    expect(html).not.toContain("is-paused");
    // With several items the progress bar stays active and un-paused.
    expect(html).not.toContain("is-swapping");
  });

  it("renders only the active recommendation and ignores extra items beyond three", () => {
    const fourth: GuideOctocatItem = {
      key: "repo-4",
      kind: "repo",
      title: "acme/quasar",
      body: "A fourth repository",
      meta: "Python · 80 stars",
      href: "/repos/acme/quasar",
      cta: "View repository",
      speech: "Hand-reviewed repository",
    };
    const html = render([...ITEMS, fourth]);

    expect(html.match(/class="guide-rec(?:"| )/g)?.length).toBe(1);
    expect(html).toContain("/repos/acme/widget");
    expect(html).not.toContain("/repos/acme/gadget");
    expect(html).not.toContain("/repos/acme/rocket");
    expect(html).not.toContain("/repos/acme/quasar");
  });

  it("renders nothing when no highlight items are supplied", () => {
    expect(render([])).toBe("");
  });
});
