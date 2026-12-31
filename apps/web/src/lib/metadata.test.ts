import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/site", () => ({
  canonicalUrl: (path: string) => `https://mugen.example${path}`,
  pageTitle: (page: string) => `${page} · MUGEN`,
  SITE_NAME: "MUGEN",
  SITE_TAGLINE: "Find a welcoming open-source repo.",
}));

import { pageMetadata } from "./metadata";

describe("pageMetadata", () => {
  it("sets a per-page title, canonical URL and Open Graph card", () => {
    const metadata = pageMetadata({
      title: "Projects",
      description: "Browse curated repositories.",
      path: "/projects",
    });

    expect(metadata.title).toBe("Projects · MUGEN");
    expect(metadata.alternates?.canonical).toBe("https://mugen.example/projects");
    expect(metadata.openGraph).toMatchObject({
      title: "Projects · MUGEN",
      description: "Browse curated repositories.",
      url: "https://mugen.example/projects",
      siteName: "MUGEN",
      type: "website",
    });
    expect(metadata.openGraph?.images).toEqual([
      {
        url: "https://mugen.example/opengraph-image",
        width: 1200,
        height: 630,
        alt: "MUGEN — Find a welcoming open-source repo.",
      },
    ]);
  });

  it("supports a page-specific Open Graph image", () => {
    const metadata = pageMetadata({
      title: "acme/widget",
      description: "A toolkit.",
      path: "/repos/acme/widget",
      imagePath: "/repos/acme/widget/opengraph-image",
      imageAlt: "acme/widget on MUGEN",
    });
    expect(metadata.openGraph?.images).toEqual([
      {
        url: "https://mugen.example/repos/acme/widget/opengraph-image",
        width: 1200,
        height: 630,
        alt: "acme/widget on MUGEN",
      },
    ]);
  });

  it("passes through robots directives when supplied", () => {
    const metadata = pageMetadata({
      title: "Missing",
      description: "Not found.",
      path: "/missing",
      robots: { index: false, follow: false },
    });
    expect(metadata.robots).toEqual({ index: false, follow: false });
  });
});
