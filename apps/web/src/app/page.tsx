import { Suspense } from "react";
import { ExploreProjectsButton } from "@/components/ExploreProjectsButton";
import { HomeExpChip } from "@/components/HomeExpChip";
import { HomeGuide } from "@/components/HomeGuide";
import { NetFieldStage } from "@/components/NetFieldStage";
import { RevealWords } from "@/components/RevealWords";
import { getTrendingRepos } from "@/lib/data";

// Query (1): listRepos(trending, limit 6), tag-cached (`home`) with a 60s
// revalidate. The page HTML is dynamic only because the proxy supplies a
// per-request CSP nonce. The first viewport is the interactive net hero; the
// full searchable catalog lives on `/projects`. The viewer EXP chip streams in
// separately so the hero never waits on Auth.js/Postgres.

export default async function HomePage() {
  const repos = await getTrendingRepos(6);

  return (
    <>
      <section className="home-hero" aria-labelledby="home-hero-title">
        <NetFieldStage repos={repos}>
          <Suspense fallback={null}>
            <HomeExpChip />
          </Suspense>
          <div className="home-hero-inner">
            <h1 id="home-hero-title" className="home-hero-title">
              <span
                className="home-hero-title-line"
                data-reveal="hero-line"
                suppressHydrationWarning
              >
                <RevealWords text="Find the repo." start={0} />
              </span>
              <span
                className="home-hero-title-line"
                data-reveal="hero-line"
                suppressHydrationWarning
              >
                <RevealWords text="Claim the issue." start={2} />
              </span>
              <span
                className="home-hero-title-line home-hero-title-accent"
                data-reveal="hero-line"
                suppressHydrationWarning
              >
                <RevealWords text="Earn EXP." start={4} />
              </span>
            </h1>
            <p className="home-hero-lede" data-reveal="hero-lede" suppressHydrationWarning>
              <RevealWords
                text="MUGEN is a hand-curated directory of active open-source repositories. Pick a rated starter issue, ship the pull request, and earn EXP when it merges."
                start={1}
              />
            </p>
            <div className="home-hero-actions">
              <ExploreProjectsButton />
            </div>
          </div>
        </NetFieldStage>
      </section>
      <HomeGuide repos={repos} />
    </>
  );
}
