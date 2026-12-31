import { Analytics } from "@vercel/analytics/next";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { type ReactNode, Suspense } from "react";
import { AnalyticsBeacon } from "@/components/AnalyticsBeacon";
import { HomeRepoStarButton } from "@/components/HomeRepoStarButton";
import { PageEnter } from "@/components/PageEnter";
import { PaperBackground } from "@/components/PaperBackground";
import { PaperFooter } from "@/components/PaperFooter";
import { ScrollRevealObserver } from "@/components/ScrollRevealObserver";
import { SiteHeader } from "@/components/SiteHeader";
import { ViewerFooterAdminLink, ViewerSiteHeader } from "@/components/ViewerChrome";
import { canonicalUrl, pageTitle, SITE_NAME, SITE_TAGLINE, siteUrl } from "@/lib/site";
import { parseTheme, THEME_COOKIE_NAME } from "@/lib/theme";
import "./globals.css";
import "./paper.css";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: pageTitle("Home"), template: "%s" },
  description: SITE_TAGLINE,
  openGraph: {
    title: SITE_NAME,
    description: SITE_TAGLINE,
    url: siteUrl(),
    siteName: SITE_NAME,
    type: "website",
    images: [
      {
        url: canonicalUrl("/opengraph-image"),
        width: 1200,
        height: 630,
        alt: `${SITE_NAME} — ${SITE_TAGLINE}`,
      },
    ],
  },
  robots: { index: true, follow: true },
};

export default async function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  // A fresh proxy nonce is attached to every request, so pages cannot be
  // statically pre-rendered without one. Data stays cached in `unstable_cache`
  // (home/trending/leaderboard/repo tags); only the HTML shell is dynamic and
  // personalized slots stream in behind Suspense.
  await connection();
  const cookieStore = await cookies();
  const theme = parseTheme(cookieStore.get(THEME_COOKIE_NAME)?.value) ?? undefined;
  return (
    <html lang="en" data-theme={theme} suppressHydrationWarning>
      <body className="paper-body">
        <PaperBackground />
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <Suspense fallback={<SiteHeader pending theme={theme} />}>
          <ViewerSiteHeader theme={theme} />
        </Suspense>
        <HomeRepoStarButton />
        <main id="main" className="site-main">
          <PageEnter>{children}</PageEnter>
        </main>
        <PaperFooter
          adminLink={
            <Suspense fallback={null}>
              <ViewerFooterAdminLink />
            </Suspense>
          }
        />
        <ScrollRevealObserver />
        <AnalyticsBeacon />
        <Analytics />
      </body>
    </html>
  );
}
