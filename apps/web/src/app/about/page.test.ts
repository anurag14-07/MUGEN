import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

// Avoids loading/validating the full web env just for canonical URLs in metadata.
vi.mock("@/lib/site", () => ({
  canonicalUrl: (path: string) => `https://mugen.example${path}`,
  pageTitle: (page: string) => `${page} · MUGEN`,
  SITE_NAME: "MUGEN",
  SITE_TAGLINE: "Find a welcoming open-source repo.",
}));

import AboutPage from "./page";

describe("AboutPage", () => {
  it("explains the curated network, sharing repos, EXP and in-app notifications", () => {
    const html = renderToString(AboutPage()).replace(/<!-- -->/g, "");
    expect(html).toContain('<h1 data-reveal="words">');
    expect(html.replace(/<[^>]+>/g, "").replace(/\s+/g, " ")).toContain("About MUGEN");
    expect(html).toContain("Human curation");
    expect(html).toContain('href="/projects"');
    expect(html).toContain('href="/my-repo"');
    expect(html).toContain('href="/my-repo#track-your-projects"');
    expect(html).not.toContain("/my/submissions");
    expect(html).toContain("Claims and EXP");
    expect(html).toContain('href="/how-points-work"');
    expect(html).toContain("How EXP works");
    expect(html).toContain("In-app notifications");
    expect(html).toContain('href="/privacy"');
    expect(html).toContain('href="/terms"');
  });
});
