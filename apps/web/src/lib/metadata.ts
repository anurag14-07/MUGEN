import type { Metadata } from "next";
import { canonicalUrl, pageTitle, SITE_NAME, SITE_TAGLINE } from "./site";

export interface PageMetadataInput {
  readonly title: string;
  readonly description: string;
  readonly path: string;
  readonly robots?: Metadata["robots"];
  /** Route path of a page-specific Open Graph image; defaults to the site card. */
  readonly imagePath?: string;
  readonly imageAlt?: string;
}

/**
 * Complete per-page metadata for public pages. Each page gets its own Open
 * Graph title, description and canonical URL instead of inheriting the
 * homepage card from the root layout.
 */
export function pageMetadata({
  title,
  description,
  path,
  robots,
  imagePath = "/opengraph-image",
  imageAlt = `${SITE_NAME} — ${SITE_TAGLINE}`,
}: PageMetadataInput): Metadata {
  const fullTitle = pageTitle(title);
  const url = canonicalUrl(path);
  return {
    title: fullTitle,
    description,
    alternates: { canonical: url },
    ...(robots !== undefined ? { robots } : {}),
    openGraph: {
      title: fullTitle,
      description,
      url,
      siteName: SITE_NAME,
      type: "website",
      images: [
        {
          url: canonicalUrl(imagePath),
          width: 1200,
          height: 630,
          alt: imageAlt,
        },
      ],
    },
  };
}
