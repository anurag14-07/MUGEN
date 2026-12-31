import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync(new URL("./paper.css", import.meta.url), "utf8");

function rulesFor(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const blocks = [...css.matchAll(new RegExp(`${escaped}\\s*\\{([^}]*)\\}`, "g"))].map(
    (match) => match[1] ?? "",
  );
  expect(blocks.length, selector).toBeGreaterThan(0);
  return blocks.join("\n");
}

function reducedMotionBlocks(): string {
  const blocks = [
    ...css.matchAll(/@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{([\s\S]*?)\n\}/g),
  ].map((match) => match[1] ?? "");
  expect(blocks.length).toBeGreaterThan(0);
  return blocks.join("\n");
}

describe("admin console metallic glow", () => {
  it("defines theme-aware full-color admin glow tokens for light, dark and OS dark", () => {
    for (const token of [
      "--admin-glow-core",
      "--admin-glow-mid",
      "--admin-glow-edge",
      "--admin-glow-accent",
    ]) {
      expect(css.match(new RegExp(`${token}:`, "g"))?.length ?? 0).toBeGreaterThanOrEqual(3);
    }
    expect(css).toContain("--admin-glow-core: rgba(186, 230, 253, 0.85);");
    expect(css).toContain("--admin-glow-core: rgba(103, 232, 249, 0.36);");
    expect(css).toContain("--admin-glow-accent: rgba(249, 168, 212, 0.32);");
    expect(css).toContain("--admin-glow-accent: rgba(251, 113, 133, 0.28);");
  });

  it("paints continuously drifting, color-cycling glow layers behind unboxed admin content without widening the page", () => {
    const consoleRule = rulesFor(".paper-body .site-main .admin-console");
    expect(consoleRule).toContain("position: relative;");
    expect(consoleRule).toContain("isolation: isolate;");
    expect(consoleRule).toContain("overflow: visible;");
    expect(consoleRule).toContain("border: 0;");
    expect(consoleRule).toContain("border-radius: 0;");
    expect(consoleRule).toContain("background: transparent;");
    expect(consoleRule).toContain("box-shadow: none;");
    expect(consoleRule).not.toContain("padding:");
    expect(rulesFor(".paper-body .site-main")).toContain("overflow-x: clip;");

    const before = rulesFor(".paper-body .site-main .admin-console::before");
    const after = rulesFor(".paper-body .site-main .admin-console::after");
    expect(before).toContain("admin-glow-drift 18s ease-in-out infinite alternate,");
    expect(before).toContain("admin-glow-hue 16s linear infinite;");
    expect(after).toContain("admin-glow-drift-reverse 24s ease-in-out infinite alternate,");
    expect(after).toContain("admin-glow-hue-reverse 26s linear infinite;");
    for (const token of [
      "--admin-glow-core",
      "--admin-glow-mid",
      "--admin-glow-edge",
      "--admin-glow-accent",
    ]) {
      expect(before).toContain(`var(${token})`);
    }
    expect(css).toContain("@keyframes admin-glow-drift {");
    expect(css).toContain("@keyframes admin-glow-drift-reverse {");
    expect(css).toContain("@keyframes admin-glow-hue {");
    expect(css).toContain("@keyframes admin-glow-hue-reverse {");
    expect(css).toContain("hue-rotate(0deg)");
    expect(css).toContain("hue-rotate(360deg)");
  });

  it("keeps admin panels readable over the glow and disables motion under reduced motion", () => {
    expect(rulesFor(".paper-body .site-main .admin-console .admin-panel")).toContain(
      "background: light-dark(rgba(255, 255, 255, 0.68), rgba(17, 17, 21, 0.76));",
    );
    expect(rulesFor(".paper-body .site-main .admin-console > .lede")).toContain(
      "color: var(--admin-fg);",
    );
    expect(rulesFor(".paper-body .site-main .admin-console .admin-session")).toContain(
      "color: var(--admin-fg);",
    );
    expect(rulesFor(".paper-body .site-main .admin-console .eyebrow")).toContain(
      "color: var(--admin-accent-deep);",
    );

    const reduced = reducedMotionBlocks();
    expect(reduced).toContain(".paper-body .site-main .admin-console::before");
    expect(reduced).toContain(".paper-body .site-main .admin-console::after");
    expect(reduced).toContain("animation: none;");
  });
});

describe("day-sky clouds and theme transition", () => {
  it("layers a fixed light-sky gradient, clouds and dark veil behind page chrome on every route", () => {
    const sky = rulesFor(".home-sky");
    expect(sky).toContain("position: fixed;");
    expect(sky).toContain("inset: 0;");
    expect(sky).toContain("z-index: 0;");
    expect(sky).toContain("overflow: hidden;");
    expect(sky).toContain("pointer-events: none;");

    expect(rulesFor(".home-sky-gradient")).toContain("linear-gradient(180deg, #78b8f5 0%");
    expect(rulesFor(".home-sky-gradient")).toContain("opacity: var(--home-sky-light);");
    expect(rulesFor(".home-sky-clouds")).toContain("opacity: var(--home-sky-light);");
    expect(rulesFor(".home-sky-veil")).toContain("background: #0b0b0f;");
    expect(css).toContain(':root[data-theme="light"] {\n  --home-sky-light: 1;');
    expect(css).toMatch(
      /@media \(prefers-color-scheme: light\)\s*\{\s*:root:not\(\[data-theme="dark"\]\)\s*\{\s*--home-sky-light: 1;/,
    );
    expect(css.match(/^\.home-sky-cloud-\d \{/gm)).toHaveLength(7);
  });

  it("slides clouds out, dims, and fades the veil out to reveal stars when dark commits", () => {
    expect(rulesFor(':root[data-sky-phase="clouds-out"] .home-sky-cloud')).toContain(
      "home-sky-clouds-out 520ms",
    );
    expect(rulesFor(':root[data-sky-phase="dim"] .home-sky-veil')).toContain(
      "home-sky-veil-in 480ms",
    );
    expect(rulesFor(':root[data-sky-phase="dim"] .home-sky-cloud')).toContain(
      "translate3d(var(--cloud-exit-x, 125vw), 0, 0);",
    );
    expect(rulesFor(':root[data-sky-phase="stars-in"] .home-sky-veil')).toContain(
      "home-sky-veil-out 600ms",
    );
    expect(css).toContain("@keyframes home-sky-clouds-out {");
    expect(css).toContain("@keyframes home-sky-veil-in {");
    expect(css).toContain("@keyframes home-sky-veil-out {");
  });

  it("slides clouds in first and then fades the blue sky over the stars when light commits", () => {
    const phaseGroup = rulesFor(
      ':root[data-sky-phase="clouds-in"] .home-sky-clouds,\n:root[data-sky-phase="lighten"] .home-sky-clouds',
    );
    expect(phaseGroup).toContain("opacity: 1;");
    expect(rulesFor(':root[data-sky-phase="clouds-in"] .home-sky-cloud')).toContain(
      "home-sky-clouds-in 520ms",
    );
    expect(rulesFor(':root[data-sky-phase="lighten"] .home-sky-gradient')).toContain(
      "home-sky-lighten 600ms",
    );
    expect(rulesFor(".home-net-canvas")).toContain("opacity: calc(1 - var(--home-sky-light));");
    expect(rulesFor(':root[data-sky-phase="lighten"] .home-net-canvas')).toContain(
      "home-net-stars-out 600ms",
    );
    expect(css).toContain("@keyframes home-sky-clouds-in {");
    expect(css).toContain("@keyframes home-sky-lighten {");
    expect(css).toContain("@keyframes home-net-stars-out {");
  });

  it("staggers a cloud entrance animation like the hero letter reveal while floating", () => {
    const shape = rulesFor(".home-sky-cloud-shape");
    expect(shape).toContain("home-sky-cloud-enter 900ms cubic-bezier(0.2, 1.18, 0.32, 1)");
    expect(shape).toContain("var(--cloud-enter-delay, 0ms)");
    expect(shape).toContain("home-cloud-float var(--cloud-float, 18s)");
    expect(css).toContain("@keyframes home-sky-cloud-enter {");
    const keyframes = css.slice(
      css.indexOf("@keyframes home-sky-cloud-enter {"),
      css.indexOf("@keyframes home-cloud-float {"),
    );
    expect(keyframes).toContain("opacity: 0;");
    expect(keyframes).toContain("translate: 0 26px;");
    expect(keyframes).toContain("scale: 0.94;");
    expect(keyframes).toContain("opacity: 1;");
    expect(keyframes).toContain("translate: 0 0;");
    expect(keyframes).toContain("scale: 1;");

    const delays = Array.from({ length: 7 }, (_, index) =>
      rulesFor(`.home-sky-cloud-${index + 1}`).match(/--cloud-enter-delay:\s*(\d+)ms/),
    ).map((match) => Number(match?.[1] ?? Number.NaN));
    expect(delays.every((delay) => Number.isFinite(delay))).toBe(true);
    expect(new Set(delays).size).toBeGreaterThanOrEqual(6);
    expect(Math.min(...delays)).toBe(0);
    expect(Math.max(...delays)).toBeGreaterThanOrEqual(180);
  });

  it("disables cloud entrance, float and sky phase motion under reduced motion", () => {
    const reduced = reducedMotionBlocks();
    expect(reduced).toContain(".home-sky-cloud-shape");
    expect(reduced).toContain(":root[data-sky-phase] .home-sky-cloud,");
    expect(reduced).toContain(":root[data-sky-phase] .home-sky-veil,");
    expect(reduced).toContain(":root[data-sky-phase] .home-sky-gradient,");
    expect(reduced).toContain(":root[data-sky-phase] .home-net-canvas");
    expect(reduced).toContain("animation: none !important;");
    expect(reduced).toContain("opacity: var(--home-sky-light) !important;");
  });
});

describe("footer surface", () => {
  it("renders the footer on an opaque page-colored surface", () => {
    expect(rulesFor(".paper-footer")).toContain("background: var(--paper-bg);");
  });
});

describe("my-repo login glow panel and dashboard gate", () => {
  it("gives the signed-out login panel the same unboxed glow treatment as the submission form", () => {
    const base = rulesFor(
      ".paper-body .site-main .my-repo-share-panel,\n.paper-body .site-main .my-repo-login-panel",
    );
    expect(base).toContain("padding: 0;");
    expect(base).toContain("border: 0;");
    expect(base).toContain("border-radius: 0;");
    expect(base).toContain("background: transparent;");
    expect(base).toContain("box-shadow: none;");
    expect(base).toContain("isolation: isolate;");

    const glow = rulesFor(
      ".paper-body .site-main .my-repo-share-panel::before,\n.paper-body .site-main .my-repo-login-panel::before",
    );
    expect(glow).toContain("z-index: -1;");
    expect(glow).toContain("var(--form-glow-core)");
    expect(glow).toContain("var(--form-glow-mid)");
    expect(glow).toContain("var(--form-glow-edge)");
    expect(glow).toContain("filter: blur(32px);");
    expect(glow).toContain("animation: my-repo-form-glow 14s ease-in-out infinite alternate;");

    const mobile = css.slice(css.indexOf("@media (max-width: 640px)"));
    expect(mobile).toContain(
      ".paper-body .site-main .my-repo-share-panel,\n  .paper-body .site-main .my-repo-login-panel {\n    padding: 0;\n    border-radius: 0;\n  }",
    );
    expect(reducedMotionBlocks()).toContain(".paper-body .site-main .my-repo-login-panel::before");
  });

  it("slows the metallic button shine to a 12s cycle on Explore and shared primary buttons", () => {
    expect(rulesFor(".explore-metallic-btn::after")).toContain(
      "animation: metallic-blue-shine 12s cubic-bezier(0.4, 0, 0.2, 1) infinite;",
    );
    expect(
      rulesFor(
        ".paper-btn-primary::after,\n.project-filter-shell .btn::after,\n.paper-body .btn-primary::after,\n.paper-body .site-main .admin-console .btn-primary::after",
      ),
    ).toContain("animation: metallic-blue-shine 12s cubic-bezier(0.4, 0, 0.2, 1) infinite;");
  });
});

describe("mobile navigation", () => {
  it("keeps every nav link visible with compact touch targets on narrow screens", () => {
    expect(css).not.toContain('.site-nav-link[href="/about"]');

    const mobileStart = css.indexOf("@media (max-width: 640px)");
    const narrowStart = css.indexOf("@media (max-width: 380px)");
    const reducedStart = css.indexOf("@media (prefers-reduced-motion: reduce)", narrowStart);
    expect(mobileStart).toBeGreaterThan(-1);
    expect(narrowStart).toBeGreaterThan(mobileStart);
    expect(reducedStart).toBeGreaterThan(narrowStart);

    const mobile = css.slice(mobileStart, narrowStart);
    expect(mobile).toMatch(/\.site-nav-link\s*\{[^}]*min-height:\s*44px;/);
    expect(mobile).toMatch(/\.site-nav-cta\s*\{[^}]*min-height:\s*44px;/);

    const narrow = css.slice(narrowStart, reducedStart);
    expect(narrow).toMatch(/\.site-nav-link\s*\{[^}]*min-height:\s*44px;/);
    expect(narrow).toMatch(/\.site-nav-link\s*\{[^}]*padding:\s*6px 6px;/);
    expect(narrow).toMatch(/\.site-nav-link\s*\{[^}]*font-size:\s*11\.5px;/);
    expect(narrow).not.toContain("display: none");
  });
});
