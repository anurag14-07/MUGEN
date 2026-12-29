/**
 * Pure geometry for the day/night wave transition.
 *
 * The View Transitions API clips the incoming snapshot with a `clip-path:
 * polygon(...)`. Each frame describes the same number of vertices so browsers
 * can interpolate between polygons. The front expands quickly from the theme
 * toggle and then decelerates like a real ripple; three phase-warped harmonics
 * give the crest uneven swells, secondary chop and fine ripples instead of a
 * regular flower shape. The ripple energy fades to a clean circle at full
 * viewport coverage.
 */

export interface ThemeWaveInput {
  /** Viewport dimensions in CSS pixels. */
  readonly width: number;
  readonly height: number;
  /** Wave origin (the theme toggle center) in viewport CSS pixels. */
  readonly x: number;
  readonly y: number;
  /** Vertex count around the wavefront. Defaults to 64. */
  readonly vertices?: number;
  /** Number of keyframes between the origin and full coverage. Defaults to 24. */
  readonly steps?: number;
}

export const THEME_WAVE_DURATION_MS = 900;

const DEFAULT_VERTICES = 64;
const MIN_VERTICES = 12;
const MAX_VERTICES = 128;
const DEFAULT_STEPS = 24;
const MIN_STEPS = 2;
const MAX_STEPS = 48;
const WAVE_AMPLITUDE_RATIO = 0.062;
const WAVE_TRAVEL_CYCLES = 1.15;
/** Fast initial ripple spread that eases into the viewport edges. */
const WAVE_EXPANSION_CURVE = 1.65;
/** Extra margin so the final, ripple-free polygon always covers every corner. */
const COVER_MARGIN_RATIO = 1.04;
const COVER_MARGIN_PX = 6;

function finite(value: number, fallback: number): number {
  return Number.isFinite(value) ? value : fallback;
}

function clampInteger(
  value: number | undefined,
  fallback: number,
  min: number,
  max: number,
): number {
  if (value === undefined || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.round(value)));
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

/** Furthest corner distance from the wave origin, plus a small cover margin. */
export function themeWaveCoverRadius(
  input: Pick<ThemeWaveInput, "width" | "height" | "x" | "y">,
): number {
  const width = Math.max(0, finite(input.width, 0));
  const height = Math.max(0, finite(input.height, 0));
  const x = Math.min(width, Math.max(0, finite(input.x, width / 2)));
  const y = Math.min(height, Math.max(0, finite(input.y, height / 2)));
  const radius = Math.hypot(Math.max(x, width - x), Math.max(y, height - y));
  return radius * COVER_MARGIN_RATIO + COVER_MARGIN_PX;
}

function waveRadiusAtProgress(coverRadius: number, progress: number): number {
  return coverRadius * (1 - (1 - progress) ** WAVE_EXPANSION_CURVE);
}

/**
 * One closed polygon around the origin. `progress` runs 0..1; the ripple
 * travels around the ring and tapers back to a clean circle at full coverage.
 */
export function themeWavePolygon(input: {
  readonly x: number;
  readonly y: number;
  readonly radius: number;
  readonly progress: number;
  readonly vertices?: number;
}): string {
  const vertices = clampInteger(input.vertices, DEFAULT_VERTICES, MIN_VERTICES, MAX_VERTICES);
  const progress = Math.min(1, Math.max(0, finite(input.progress, 0)));
  const radius = Math.max(0, finite(input.radius, 0));
  const x = finite(input.x, 0);
  const y = finite(input.y, 0);
  // Ripple energy builds quickly from the click, swells through the middle and
  // settles before coverage so the early front already looks fluid, not circular.
  const envelope = Math.sin(Math.PI * progress ** 0.72) ** 0.8;
  const travel = progress * Math.PI * 2 * WAVE_TRAVEL_CYCLES;
  const points: string[] = [];
  for (let index = 0; index < vertices; index += 1) {
    const angle = (index / vertices) * Math.PI * 2;
    // Warp the angular coordinate so crests bunch up and stretch unevenly.
    const warpedAngle =
      angle +
      0.14 * Math.sin(angle * 2 + travel * 0.55 + 0.6) +
      0.055 * Math.sin(angle * 3 - travel * 0.8 + 1.4);
    const swell =
      (Math.sin(warpedAngle * 3 + travel * 0.9 + 0.35) +
        0.46 * Math.sin(warpedAngle * 7 - travel * 1.35 + 1.2) +
        0.18 * Math.sin(warpedAngle * 11 + travel * 1.85 + 2.5)) /
      1.64;
    const localRadius = Math.max(0, radius * (1 + swell * WAVE_AMPLITUDE_RATIO * envelope));
    points.push(
      `${round(x + Math.cos(angle) * localRadius)}px ${round(y + Math.sin(angle) * localRadius)}px`,
    );
  }
  return `polygon(${points.join(", ")})`;
}

/**
 * Ordered `clip-path` frames for a wave starting at (x, y). Every frame has the
 * same vertex count, starting with a tiny point at the toggle and ending with
 * full viewport coverage.
 */
export function themeWaveFrames(input: ThemeWaveInput): string[] {
  const width = Math.max(0, finite(input.width, 0));
  const height = Math.max(0, finite(input.height, 0));
  const x = Math.min(width, Math.max(0, finite(input.x, width / 2)));
  const y = Math.min(height, Math.max(0, finite(input.y, height / 2)));
  const vertices = clampInteger(input.vertices, DEFAULT_VERTICES, MIN_VERTICES, MAX_VERTICES);
  const steps = clampInteger(input.steps, DEFAULT_STEPS, MIN_STEPS, MAX_STEPS);
  const coverRadius = themeWaveCoverRadius({ width, height, x, y });
  const frames: string[] = [];
  for (let step = 0; step <= steps; step += 1) {
    const progress = step / steps;
    const radius = waveRadiusAtProgress(coverRadius, progress);
    frames.push(themeWavePolygon({ x, y, radius, progress, vertices }));
  }
  // Guarantee the final frame is a ripple-free circle beyond every corner.
  frames[frames.length - 1] = themeWavePolygon({
    x,
    y,
    radius: coverRadius,
    progress: 1,
    vertices,
  });
  return frames;
}
