"use client";

import Link from "next/link";
import { type FocusEvent, useEffect, useRef, useState } from "react";

export interface GuideOctocatIssue {
  readonly id: string;
  readonly number: number;
  readonly title: string;
  readonly rating: number;
  readonly points: number;
  /** On-site issue anchor so clicking never bypasses the claim flow. */
  readonly href: string;
}

export interface GuideOctocatItem {
  readonly key: string;
  readonly kind: "repo" | "guide";
  readonly title: string;
  readonly body: string;
  readonly meta: string;
  readonly href: string;
  readonly cta: string;
  readonly speech: string;
  readonly issue?: GuideOctocatIssue;
}

export interface GuideOctocatBoxProps {
  readonly items: readonly GuideOctocatItem[];
}

/** 4 seconds per repository; the progress bar uses the same duration in paper.css. */
export const GUIDE_CYCLE_MS = 4000;

const GAZE_RANGE = 320;
const GAZE_INITIAL = "GAZE: RIGHT (-21°)";
const SPEECH_RESET_MS = 1800;

function ArrowIcon() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false" className="guide-stage-arrow">
      <path
        d="M4 10h11M10.5 5.5 15 10l-4.5 4.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ChevronIcon({ direction }: { readonly direction: "prev" | "next" }) {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false" className="guide-stage-chevron">
      <path
        d={direction === "prev" ? "m12.5 4.5-5 5.5 5 5.5" : "m7.5 4.5 5 5.5-5 5.5"}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * GitHub Octocat mark from the supplied companion-box design. The mark is the
 * authentic GitHub logo path rendered inline; no external icon font is used.
 */
function OctocatMark() {
  return (
    <>
      <circle className="guide-octocat-logo-bg" cx="12" cy="12.3" r="11.2" />
      <path
        className="guide-octocat-logo-mark"
        d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"
      />
    </>
  );
}

/**
 * Sticky showcase beside the home guide (third section only), built from the
 * supplied Octocat Companion Box design. The authentic GitHub Octocat logo
 * turns toward the cursor with a springy 3D perspective, surrounded by dual
 * orbital rings, a breathing halo, click pulse waves and floating badges.
 * The bottom box shows one of the top three popular repositories at a time,
 * cycling every 4 seconds. The whole card links to its on-site repository page
 * where the issues and details live.
 *
 * CSP-safe: no external fonts/icons/scripts and no inline HTML style
 * attributes. Pointer-driven transforms are written with CSSOM at runtime.
 */
export function GuideOctocatBox({ items }: GuideOctocatBoxProps) {
  const recommendations = items.slice(0, 3);
  const catRef = useRef<HTMLSpanElement | null>(null);
  const logoRef = useRef<SVGSVGElement | null>(null);
  const gazeRef = useRef<HTMLSpanElement | null>(null);
  const targetRef = useRef({ nx: 0.45, ny: -0.2 });
  const currentRef = useRef({ nx: 0.45, ny: -0.2 });
  const speechTimerRef = useRef<number | null>(null);
  const [index, setIndex] = useState(0);
  const [speechOverride, setSpeechOverride] = useState<string | null>(null);
  const [pulse, setPulse] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = (): void => setReduced(query.matches);
    apply();
    query.addEventListener("change", apply);
    return () => query.removeEventListener("change", apply);
  }, []);

  useEffect(
    () => () => {
      if (speechTimerRef.current !== null) {
        window.clearTimeout(speechTimerRef.current);
        speechTimerRef.current = null;
      }
    },
    [],
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    const cat = catRef.current;
    const logo = logoRef.current;
    if (cat === null || logo === null) return;

    const queryMatchesReduced =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || queryMatchesReduced) {
      logo.style.removeProperty("--cat-ry");
      logo.style.removeProperty("--cat-rx");
      logo.style.removeProperty("--cat-tx");
      logo.style.removeProperty("--cat-ty");
      return;
    }

    const updateFromCursor = (clientX: number, clientY: number): void => {
      const rect = cat.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      const dx = clientX - cx;
      const dy = clientY - cy;
      const angle = Math.atan2(dy, dx);
      const deg = Math.round((angle * 180) / Math.PI);
      targetRef.current = {
        nx: Math.max(-1, Math.min(1, dx / GAZE_RANGE)),
        ny: Math.max(-1, Math.min(1, dy / GAZE_RANGE)),
      };
      const direction = dx > 40 ? "RIGHT" : dx < -40 ? "LEFT" : "CENTER";
      if (gazeRef.current !== null) {
        gazeRef.current.textContent = `GAZE: ${direction} (${deg}°)`;
      }
    };

    const applyTransform = (): void => {
      const current = currentRef.current;
      logo.style.setProperty("--cat-ry", `${(current.nx * 22).toFixed(1)}deg`);
      logo.style.setProperty("--cat-rx", `${(-current.ny * 16).toFixed(1)}deg`);
      logo.style.setProperty("--cat-tx", `${(current.nx * 8).toFixed(1)}px`);
      logo.style.setProperty("--cat-ty", `${(current.ny * 5).toFixed(1)}px`);
    };

    const handleMove = (event: MouseEvent): void => {
      updateFromCursor(event.clientX, event.clientY);
    };

    updateFromCursor(window.innerWidth * 0.78, window.innerHeight * 0.35);
    applyTransform();

    let frame = 0;
    const tick = (): void => {
      const target = targetRef.current;
      const current = currentRef.current;
      current.nx += (target.nx - current.nx) * 0.12;
      current.ny += (target.ny - current.ny) * 0.12;
      applyTransform();
      frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    window.addEventListener("mousemove", handleMove, { passive: true });

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("mousemove", handleMove);
    };
  }, [reduced]);

  if (recommendations.length === 0) return null;
  const activeIndex = index % recommendations.length;
  const active = recommendations[activeIndex];
  if (active === undefined) return null;

  const speech = speechOverride ?? active.speech;

  function clearSpeechTimer(): void {
    if (speechTimerRef.current !== null) {
      window.clearTimeout(speechTimerRef.current);
      speechTimerRef.current = null;
    }
  }

  function goTo(next: number): void {
    const normalized =
      ((next % recommendations.length) + recommendations.length) % recommendations.length;
    setIndex(normalized);
    setSpeechOverride(null);
    clearSpeechTimer();
  }

  function triggerPulse(): void {
    setPulse((value) => value + 1);
  }

  function handlePulse(): void {
    triggerPulse();
    setSpeechOverride("Meow! Ready to merge?");
    clearSpeechTimer();
    speechTimerRef.current = window.setTimeout(() => {
      speechTimerRef.current = null;
      setSpeechOverride(null);
    }, SPEECH_RESET_MS);
  }

  function step(delta: number): void {
    triggerPulse();
    goTo(index + delta);
  }

  function handleProgressEnd(): void {
    if (paused || reduced || recommendations.length <= 1) return;
    goTo(index + 1);
  }

  function handleBlur(event: FocusEvent<HTMLElement>): void {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setPaused(false);
    }
  }

  const progressPaused = paused || reduced || recommendations.length <= 1;

  return (
    <aside
      className="guide-octocat"
      aria-label="MUGEN highlights"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={handleBlur}
    >
      <div className="guide-octocat-bar">
        <span className="guide-speech-pill mono">{`"${speech}"`}</span>
        <span className="guide-gaze-readout mono" ref={gazeRef} aria-hidden="true">
          {GAZE_INITIAL}
        </span>
      </div>

      <button
        type="button"
        className="guide-octocat-stage"
        onClick={handlePulse}
        aria-label="Send a pulse to the Octocat"
      >
        <span
          key={`pulse-a-${pulse}`}
          className={`guide-pulse-ring${pulse > 0 ? " is-active" : ""}`}
          aria-hidden="true"
        />
        <span
          key={`pulse-b-${pulse}`}
          className={`guide-pulse-ring guide-pulse-ring-delayed${pulse > 0 ? " is-active" : ""}`}
          aria-hidden="true"
        />

        <span className="guide-octocat-halo" aria-hidden="true" />

        <svg
          viewBox="0 0 280 280"
          className="guide-orbit-svg guide-orbit-outer"
          aria-hidden="true"
          focusable="false"
        >
          <circle className="guide-orbit-track" cx="140" cy="140" r="132" />
          <circle className="guide-orbit-node guide-orbit-node-ink" cx="140" cy="8" r="3.5" />
          <circle className="guide-orbit-node guide-orbit-node-green" cx="254" cy="206" r="3.5" />
          <circle className="guide-orbit-node guide-orbit-node-orange" cx="26" cy="206" r="3.5" />
        </svg>

        <svg
          viewBox="0 0 280 280"
          className="guide-orbit-svg guide-orbit-inner"
          aria-hidden="true"
          focusable="false"
        >
          <circle className="guide-orbit-track-inner" cx="140" cy="140" r="118" />
          <path
            className="guide-orbit-arc guide-orbit-arc-orange"
            d="M 140 22 A 118 118 0 0 1 223 56"
          />
          <path
            className="guide-orbit-arc guide-orbit-arc-green"
            d="M 140 258 A 118 118 0 0 1 57 224"
          />
          <circle className="guide-orbit-muted" cx="258" cy="140" r="2.5" />
          <circle className="guide-orbit-muted" cx="22" cy="140" r="2.5" />
        </svg>

        <span className="guide-badge guide-badge-pr" aria-hidden="true">
          <span className="guide-badge-dot" />
          PR ready
        </span>
        <span className="guide-badge guide-badge-push" aria-hidden="true">
          git push
        </span>
        <span className="guide-badge guide-badge-sync" aria-hidden="true">
          ★ sync
        </span>

        <span className="guide-octocat-cat" ref={catRef} aria-hidden="true">
          <svg
            className="guide-octocat-logo"
            viewBox="0 0 24 24"
            ref={logoRef}
            role="img"
            aria-label="Interactive GitHub Octocat logo turning toward your cursor"
          >
            <OctocatMark />
          </svg>
        </span>
      </button>

      <div className="guide-stage-issue guide-recs">
        <div className="guide-recs-head">
          <span className="guide-recs-label mono">Popular repositories</span>
          <div className="guide-stage-actions">
            <button
              type="button"
              className="guide-stage-btn"
              onClick={() => step(-1)}
              aria-label="Previous repository"
            >
              <ChevronIcon direction="prev" />
            </button>
            <button
              type="button"
              className="guide-stage-btn"
              onClick={() => step(1)}
              aria-label="Next repository"
            >
              <ChevronIcon direction="next" />
            </button>
          </div>
        </div>

        <Link
          key={active.key}
          className="guide-rec is-active"
          href={active.issue?.href ?? active.href}
        >
          <span className="guide-rec-dot" aria-hidden="true" />
          <span className="guide-rec-copy">
            <span className="guide-rec-name">{active.title}</span>
            <span className="guide-rec-detail">
              {active.issue !== undefined
                ? `#${active.issue.number} · ${active.issue.title}`
                : active.meta}
            </span>
          </span>
          <span className="guide-rec-arrow" aria-hidden="true">
            <ArrowIcon />
          </span>
        </Link>

        <div className="guide-stage-progress" aria-hidden="true">
          <span
            key={index}
            className={`guide-stage-progress-fill${progressPaused ? " is-paused" : ""}`}
            onAnimationEnd={handleProgressEnd}
          />
        </div>
      </div>
    </aside>
  );
}
