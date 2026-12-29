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
