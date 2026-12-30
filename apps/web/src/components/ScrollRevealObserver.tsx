"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import {
  initScrollReveal,
  REVEAL_OBSERVER_ROOT_MARGIN,
  REVEAL_OBSERVER_THRESHOLD,
  type RevealObserver,
} from "@/lib/scroll-reveal";

/**
 * Global client hook for CSS scroll reveals. It only toggles data attributes;
 * all timing and transforms live in `paper.css` under
 * `html[data-scroll-motion="ready"]` and `prefers-reduced-motion: no-preference`.
 */
export function ScrollRevealObserver() {
  const pathname = usePathname();

  // biome-ignore lint/correctness/useExhaustiveDependencies: re-run per route so newly rendered reveal targets are observed
  useEffect(() => {
    const root = document.documentElement;
    const targets = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]"));
    const reducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const createObserver = (
      onIntersect: (target: HTMLElement) => void,
    ): RevealObserver<HTMLElement> | null => {
      if (typeof IntersectionObserver !== "function") return null;
      const observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) onIntersect(entry.target as HTMLElement);
          }
        },
        {
          rootMargin: REVEAL_OBSERVER_ROOT_MARGIN,
          threshold: REVEAL_OBSERVER_THRESHOLD,
        },
      );
      return {
        observe: (target) => observer.observe(target),
        unobserve: (target) => observer.unobserve(target),
        disconnect: () => observer.disconnect(),
      };
    };

    // Suspense-streamed results and query-only navigations (filters, tabs)
    // insert new `[data-reveal]` nodes after this effect has run. Observe them
    // as they appear so they are never stranded in the hidden pre-reveal state.
    const watchAdded = (
      onAdded: (targets: readonly HTMLElement[]) => void,
    ): (() => void) | null => {
      if (typeof MutationObserver !== "function" || document.body === null) return null;
      const mutationObserver = new MutationObserver((mutations) => {
        const added = new Set<HTMLElement>();
        for (const mutation of mutations) {
          for (const node of mutation.addedNodes) {
            if (!(node instanceof HTMLElement)) continue;
            if (node.matches("[data-reveal]")) added.add(node);
            for (const nested of node.querySelectorAll<HTMLElement>("[data-reveal]")) {
              added.add(nested);
            }
          }
        }
        if (added.size > 0) onAdded(Array.from(added));
      });
      mutationObserver.observe(document.body, { childList: true, subtree: true });
      return () => mutationObserver.disconnect();
    };

    return initScrollReveal<HTMLElement>({
      root,
      targets,
      reducedMotion,
      createObserver,
      watchAdded,
    });
  }, [pathname]);

  return null;
}
