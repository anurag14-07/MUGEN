"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  applyDocumentTheme,
  persistTheme,
  prefersReducedMotion,
  readDocumentTheme,
  subscribeTheme,
  type Theme,
} from "@/lib/theme";
import { THEME_WAVE_DURATION_MS, themeWaveFrames } from "@/lib/theme-wave";

export interface ThemeToggleProps {
  /** Theme resolved on the server from the cookie; omitted when following the OS. */
  readonly initialTheme?: Theme | undefined;
}

const FALLBACK_FADE_MS = 420;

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
 * root layout can set `data-theme` during SSR, and reveals the new palette
 * with an organic, multi-harmonic View Transition ripple that expands quickly
 * from the button and decelerates toward the viewport edges. Browsers without
 * View Transitions get a short opacity cross-fade; reduced motion switches
 * instantly.
 */
export function ThemeToggle({ initialTheme = "light" }: ThemeToggleProps) {
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const veilRef = useRef<HTMLSpanElement | null>(null);
  const [theme, setTheme] = useState<Theme>(initialTheme);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setTheme(readDocumentTheme());
    return subscribeTheme((next) => setTheme(next));
  }, []);

  function toggleTheme(): void {
    const current = readDocumentTheme();
    const next: Theme = current === "dark" ? "light" : "dark";
    const commit = (): void => {
      applyDocumentTheme(next);
      persistTheme(next);
      setTheme(next);
    };

    if (typeof document === "undefined" || prefersReducedMotion()) {
      commit();
      return;
    }

    const rect = buttonRef.current?.getBoundingClientRect();
    if (typeof document.startViewTransition === "function" && rect !== undefined) {
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      const frames = themeWaveFrames({
        width: window.innerWidth,
        height: window.innerHeight,
        x,
        y,
      });
      const transition = document.startViewTransition(commit);
      transition.ready
        .then(() => {
          document.documentElement.animate(
            frames.map((clipPath) => ({ clipPath })),
            {
              duration: THEME_WAVE_DURATION_MS,
              easing: "linear",
              pseudoElement: "::view-transition-new(root)",
            },
          );
        })
        .catch(() => undefined);
      return;
    }

    const oldBackground = window.getComputedStyle(document.body).backgroundColor;
    commit();
    const veil = veilRef.current;
    if (veil !== null) {
      veil.style.background = oldBackground;
      veil.animate([{ opacity: "1" }, { opacity: "0" }], {
        duration: FALLBACK_FADE_MS,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
      });
    }
  }

  const isDark = theme === "dark";
  const label = isDark ? "Switch to day mode" : "Switch to night mode";

  return (
    <>
      <button
        ref={buttonRef}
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
      {mounted
        ? createPortal(
            <span ref={veilRef} className="theme-fallback-veil" aria-hidden="true" />,
            document.body,
          )
        : null}
    </>
  );
}
