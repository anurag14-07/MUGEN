import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

// Avoids loading/validating the full web env just for canonical URLs in metadata.
vi.mock("@/lib/site", () => ({
  canonicalUrl: (path: string) => `http://localhost${path}`,
  pageTitle: (page: string) => `${page} · MUGEN`,
  SITE_NAME: "MUGEN",
  SITE_TAGLINE: "Find a welcoming open-source repo.",
}));

import HowPointsWorkPage, { metadata } from "./page";

describe("HowPointsWorkPage", () => {
  it("renders a plain-English contributor guide with milestones and no internal spec details", () => {
    expect(process.env.NODE_ENV).toBe("development");
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    try {
      const html = renderToString(HowPointsWorkPage());
      const text = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

      expect(html).toContain('<h1 data-reveal="words">');
      expect(text).toContain("How EXP works");
      expect(text).toContain("Issue ratings");
      expect(text).toContain("500 to 2500");
      expect(text).toContain("Legend");
      expect(text).toContain("1,250 most recently updated open issues");

      // Internal engineering details must never appear on the public guide.
      for (const leak of [
        "packages/core",
        "RULES.md",
        "AI_BASE_URL",
        "AI_API_KEY",
        "pnpm ",
        "job_runs",
        "rating_input_hash",
        "heuristic",
        "calibrated",
        "--dry-run",
      ]) {
        expect(text).not.toContain(leak);
      }

      const duplicateKeyWarnings = errorSpy.mock.calls
        .map((call) => call.map((arg) => String(arg)).join(" "))
        .filter((message) => /same key|duplicate key/i.test(message));
      expect(duplicateKeyWarnings).toEqual([]);
    } finally {
      errorSpy.mockRestore();
    }
  });

  it("publishes its own canonical URL and description", () => {
    expect(metadata.alternates?.canonical).toBe("http://localhost/how-points-work");
    expect(metadata.description).toContain("plain-English");
  });
});
