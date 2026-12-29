"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { homeSkyCues } from "@/lib/home-sky";
import {
  applyDocumentTheme,
  persistTheme,
  prefersReducedMotion,
  readDocumentTheme,
  subscribeTheme,
  type Theme,
} from "@/lib/theme";

export interface ThemeToggleProps {
  /** Theme resolved on the server from the cookie; omitted when following the OS. */
  readonly initialTheme?: Theme | undefined;
}

function MoonIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" className="theme-toggle-svg">
      <path
        fill="currentColor"
        d="M20.3 14.4A8.5 8.5 0 0 1 9.6 3.7a.75.75 0 0 0-1-.9A9.9 9.9 0 1 0 21.2 15.4a.75.75 0 0 0-.9-1Z"
      />
    </svg>
  );
}

function SunIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" className="theme-toggle-svg">
      <circle cx="12" cy="12" r="4.1" fill="currentColor" />
      <g
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        fill="none"
        className="theme-toggle-rays"
      >
        <path d="M12 2.2v2.4" />
        <path d="M12 19.4v2.4" />
        <path d="M2.2 12h2.4" />
        <path d="M19.4 12h2.4" />
        <path d="m4.9 4.9 1.7 1.7" />
        <path d="m17.4 17.4 1.7 1.7" />
        <path d="m19.1 4.9-1.7 1.7" />
        <path d="m6.6 17.4-1.7 1.7" />
      </g>
    </svg>
  );
}

/**
 * Header sun/moon switch. Persists the explicit choice in a cookie so the
 * root layout can set `data-theme` during SSR. On every route it runs the
 * sky sequence (clouds slide out/in around the day-night commit) so the
 * light day sky and dark stars swap smoothly. Reduced motion switches
 * instantly.
 */
export function ThemeToggle({ initialTheme = "light" }: ThemeToggleProps) {
  const pathname = usePathname();
  const timersRef = useRef<number[]>([]);
  const pendingThemeRef = useRef<Theme | null>(null);
  const transitioningRef = useRef(false);
  const [theme, setTheme] = useState<Theme>(initialTheme);

  useEffect(() => {
    setTheme(readDocumentTheme());
    return subscribeTheme((next) => setTheme(next));
  }, []);

  // biome-ignore lint/correctness/useExhaustiveDependencies: flush a pending sky switch when the route changes or the header unmounts
  useEffect(() => {
    return () => {
      for (const timer of timersRef.current) window.clearTimeout(timer);
      timersRef.current = [];
      transitioningRef.current = false;
      const pending = pendingThemeRef.current;
      pendingThemeRef.current = null;
      if (pending !== null) {
        applyDocumentTheme(pending);
        persistTheme(pending);
        setTheme(pending);
      }
      delete document.documentElement.dataset.skyPhase;
    };
  }, [pathname]);

  function toggleTheme(): void {
    const current = readDocumentTheme();
    const next: Theme = current === "dark" ? "light" : "dark";
    const commit = (themeToCommit: Theme = next): void => {
      applyDocumentTheme(themeToCommit);
      persistTheme(themeToCommit);
      setTheme(themeToCommit);
    };

    if (typeof document === "undefined" || prefersReducedMotion()) {
      commit(next);
      return;
    }

    if (transitioningRef.current) return;
    transitioningRef.current = true;
    timersRef.current = [];
    pendingThemeRef.current = next;
    const root = document.documentElement;
    for (const cue of homeSkyCues(next)) {
      const run = (): void => {
        if (cue.commitTheme !== undefined) {
          commit(cue.commitTheme);
          pendingThemeRef.current = null;
        }
        if (cue.phase === null) {
          delete root.dataset.skyPhase;
          transitioningRef.current = false;
        } else {
          root.dataset.skyPhase = cue.phase;
        }
      };
      if (cue.atMs === 0) {
        run();
      } else {
        timersRef.current.push(window.setTimeout(run, cue.atMs));
      }
    }
  }

  const isDark = theme === "dark";
  const label = isDark ? "Switch to day mode" : "Switch to night mode";

  return (
    <button
      type="button"
      className={`theme-toggle${isDark ? " is-dark" : ""}`}
      onClick={toggleTheme}
      aria-label={label}
      aria-pressed={isDark}
      title={label}
    >
      <span className="theme-toggle-icon theme-toggle-icon-moon">
        <MoonIcon />
      </span>
      <span className="theme-toggle-icon theme-toggle-icon-sun">
        <SunIcon />
      </span>
    </button>
  );
}
