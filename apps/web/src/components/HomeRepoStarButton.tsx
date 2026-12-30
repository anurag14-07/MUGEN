"use client";

import { usePathname } from "next/navigation";

/** MUGEN's own repository; the home-page star CTA links here. */
export const MUGEN_GITHUB_REPO_URL = "https://github.com/anurag14-07/MUGEN";

/**
 * Home-page-only CTA that sends visitors to MUGEN's own GitHub repository.
 * Rendered in the root layout beside the header and positioned absolutely so
 * it lines up with the header on desktop and scrolls away with the page.
 */
export function HomeRepoStarButton() {
  const pathname = usePathname();
  if (pathname !== "/") return null;

  return (
    <a
      className="home-repo-star"
      href={MUGEN_GITHUB_REPO_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Give a star to MUGEN on GitHub (opens in a new tab)"
    >
      <svg className="home-repo-star-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path
          fill="currentColor"
          d="M12 2.6l2.9 5.88 6.49.94-4.7 4.58 1.11 6.46L12 17.4l-5.8 3.06 1.11-6.46-4.7-4.58 6.49-.94L12 2.6z"
        />
      </svg>
      <span className="home-repo-star-label">Give a star</span>
    </a>
  );
}
