import type { Metadata } from "next";
import Link from "next/link";
import { RevealWords } from "@/components/RevealWords";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = pageMetadata({
  title: "Not found",
  description: "That page or repository is not listed on MUGEN.",
  path: "/404",
  robots: { index: false, follow: false },
});

export default function NotFound() {
  return (
    <div className="shell">
      <h1 data-reveal="words" suppressHydrationWarning>
        <RevealWords text="Not found" />
      </h1>
      <p className="lede" data-reveal="words" suppressHydrationWarning>
        <RevealWords text="That page or repository is not listed." />
      </p>
      <p data-reveal="rise" suppressHydrationWarning>
        <Link href="/projects">Browse projects</Link> · <Link href="/">Go home</Link>
      </p>
    </div>
  );
}
