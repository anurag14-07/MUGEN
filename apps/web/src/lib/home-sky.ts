import type { Theme } from "./theme";

/**
 * Timings and ordered cues for the home page day/night sky transition.
 *
 * Light -> dark: clouds slide out to the frame edges, the page dims to night,
 * then the dark theme commits and the stars appear.
 * Dark -> light: clouds slide in first, the blue sky fades in over the stars,
 * then the light theme commits once the screen is fully light.
 *
 * CSS animations use matching durations in `paper.css`; the panel waits a
 * little longer than each animation so completed keyframes never snap.
 */
export type HomeSkyPhase = "clouds-out" | "dim" | "stars-in" | "clouds-in" | "lighten";

export interface HomeSkyCue {
  /** Milliseconds from the start of the theme switch. */
  readonly atMs: number;
  /** Phase attribute to apply, or null to clear it when the transition ends. */
  readonly phase: HomeSkyPhase | null;
  /** Commit the target theme as this cue runs. */
  readonly commitTheme?: Theme;
}

export const HOME_SKY_TIMING = {
  cloudsOutMs: 680,
  dimMs: 520,
  starsInMs: 640,
  cloudsInMs: 680,
  lightenMs: 640,
} as const;

export function homeSkyCues(target: Theme): readonly HomeSkyCue[] {
  const cloudsOutMs = HOME_SKY_TIMING.cloudsOutMs;
  const dimMs = cloudsOutMs + HOME_SKY_TIMING.dimMs;
  const starsInEndMs = dimMs + HOME_SKY_TIMING.starsInMs;
  if (target === "dark") {
    return [
      { atMs: 0, phase: "clouds-out" },
      { atMs: cloudsOutMs, phase: "dim" },
      { atMs: dimMs, phase: "stars-in", commitTheme: "dark" },
      { atMs: starsInEndMs, phase: null },
    ];
  }
  return [
    { atMs: 0, phase: "clouds-in" },
    { atMs: HOME_SKY_TIMING.cloudsInMs, phase: "lighten" },
    {
      atMs: HOME_SKY_TIMING.cloudsInMs + HOME_SKY_TIMING.lightenMs,
      phase: null,
      commitTheme: "light",
    },
  ];
}
