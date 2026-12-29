/**
 * Pure geometry and token state for the global paper background canvas.
 *
 * The effect is decorative: a dot grid that ripples around the pointer, a
 * short-lived constellation between the nearest dots, and drifting git
 * commit/PR tokens. Everything here is deterministic or injectable so the
 * math can be unit tested without a DOM or canvas.
 */

export interface PaperPoint {
  readonly x: number;
  readonly y: number;
}

export interface BackgroundDot {
  /** Rest position in CSS pixels. */
  readonly ox: number;
  readonly oy: number;
  /** Current animated position; updated in place each frame. */
  x: number;
  y: number;
  readonly r: number;
}

export interface DotFrame {
  readonly x: number;
  readonly y: number;
  readonly highlighted: boolean;
}

export type CommitTokenTone = "emerald" | "orange" | "slate";

export interface CommitTokenLabel {
  readonly text: string;
  readonly tone: CommitTokenTone;
}

export interface CommitToken {
  readonly x: number;
  readonly y: number;
  readonly vy: number;
  readonly swayPhase: number;
  readonly swayAmp: number;
  readonly text: string;
  readonly tone: CommitTokenTone;
  readonly alpha: number;
  readonly pill: boolean;
}

export interface ConstellationLine {
  readonly ax: number;
  readonly ay: number;
  readonly bx: number;
  readonly by: number;
  readonly alpha: number;
}

export const PAPER_BACKGROUND = {
  /** Distance between dots in CSS pixels. */
  dotStep: 36,
  /** First dot offset from the top/left edge. */
  dotStart: 18,
  dotRadius: 1.3,
  dotActiveRadius: 1.85,
  /** Radius around the pointer where dots are pushed away. */
  cursorRadius: 140,
  cursorPush: 8,
  dotEase: 0.14,
  waveAmplitude: 1.2,
  waveFrequency: 0.015,
  constellationDistance: 56,
  constellationAlpha: 0.16,
  constellationWidth: 0.75,
  tokenCount: 12,
  tokenHoverRadius: 150,
  tokenHoverBoost: 0.25,
  tokenAlphaMax: 0.75,
  tokenWrapMargin: 24,
  tokenPillPaddingX: 6,
  tokenPillTop: 11,
  tokenPillHeight: 16,
  tokenPillRadius: 4,
  /**
   * System monospace stack. Production CSP is `font-src 'self'`, so the
   * original mock's IBM Plex Mono cannot be downloaded; the browser uses its
   * monospace fallback instead.
   */
  tokenFont: '500 11px ui-monospace, "SF Mono", SFMono-Regular, Menlo, Consolas, monospace',
} as const;

/** Tuning for the metallic-blue star field shown in both themes. */
export const PAPER_BG_STARFIELD = {
  seed: 20_261_228,
  minStars: 44,
  maxStars: 150,
  areaPerStar: 11_000,
  minConstellations: 2,
  maxConstellations: 5,
  areaPerConstellation: 280_000,
  constellationScaleMin: 80,
  constellationScaleMax: 145,
  constellationScaleViewport: 0.14,
  constellationRotation: 0.24,
  starRadiusMin: 0.45,
  starRadiusMax: 1.15,
  anchorRadiusMin: 1.3,
  anchorRadiusMax: 2.1,
  twinkleMinSpeed: 0.55,
  twinkleMaxSpeed: 1.35,
  pointerRadius: 130,
  pointerBoost: 0.28,
  constellationPointerRadius: 170,
  constellationPointerMotion: 4,
  constellationPointerBoost: 0.75,
  constellationAlpha: 0.24,
  constellationPulse: 0.45,
  constellationLineWidth: 0.85,
  haloScale: 3.4,
  haloAlpha: 0.12,
  haloPulse: 0.22,
} as const;

export const PAPER_BG_SHOOTING_STAR = {
  cycle: 9,
  duration: 1.2,
  minLength: 56,
  maxLength: 108,
  minTravel: 0.42,
  maxTravel: 0.6,
} as const;

export interface BackgroundStar {
  readonly ox: number;
  readonly oy: number;
  readonly radius: number;
  readonly baseAlpha: number;
  readonly phase: number;
  readonly twinkleSpeed: number;
  /** Brightest stars use the lighter metallic-blue accent. */
  readonly accent: boolean;
}

export interface StarConstellation {
  /** Real constellation name, e.g. "Orion". */
  readonly name: string;
  /** Indices into `BackgroundStarfield.stars`, in connection order. */
  readonly stars: readonly number[];
  /** Pairs of local star indices joined by a constellation line. */
  readonly edges: readonly (readonly [number, number])[];
  /** Phase offset so each figure pulses on its own rhythm. */
  readonly phase: number;
}

export interface BackgroundStarfield {
  readonly stars: readonly BackgroundStar[];
  readonly constellations: readonly StarConstellation[];
}

export interface ShootingStar {
  /** Tail endpoint. */
  readonly ax: number;
  readonly ay: number;
  /** Leading head endpoint. */
  readonly bx: number;
  readonly by: number;
  /** 0..1 progress through the current streak. */
  readonly progress: number;
  /** Fade-in/out opacity. */
  readonly alpha: number;
}

interface ConstellationStar {
  /** Normalized offset from the figure centre in [-0.5, 0.5]. */
  readonly x: number;
  readonly y: number;
  /** Relative brightness 1.0-2.0 used for star size and accent tint. */
  readonly magnitude: number;
}

interface ConstellationDefinition {
  readonly name: string;
  readonly stars: readonly ConstellationStar[];
  readonly edges: readonly (readonly [number, number])[];
}

/**
 * Recognizable real-sky stick figures with approximate relative positions and
 * brightnesses (native star order, no arbitrary generated polygons).
 */
const CONSTELLATION_DEFINITIONS: readonly ConstellationDefinition[] = [
  {
    name: "Ursa Major",
    stars: [
      { x: -0.5, y: -0.05, magnitude: 1.6 },
      { x: -0.36, y: 0.25, magnitude: 1.5 },
      { x: -0.04, y: 0.32, magnitude: 1.4 },
      { x: 0.04, y: 0.08, magnitude: 1.1 },
      { x: 0.22, y: 0.02, magnitude: 1.6 },
      { x: 0.36, y: -0.06, magnitude: 1.5 },
      { x: 0.5, y: -0.32, magnitude: 1.7 },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0],
      [3, 4],
      [4, 5],
      [5, 6],
    ],
  },
  {
    name: "Orion",
    stars: [
      { x: -0.28, y: -0.38, magnitude: 1.9 },
      { x: 0.24, y: -0.34, magnitude: 1.6 },
      { x: -0.1, y: 0.02, magnitude: 1.4 },
      { x: 0, y: 0.06, magnitude: 1.7 },
      { x: 0.1, y: 0.1, magnitude: 1.5 },
      { x: -0.12, y: 0.42, magnitude: 1.5 },
      { x: 0.28, y: 0.38, magnitude: 2.0 },
    ],
    edges: [
      [0, 1],
      [0, 2],
      [1, 4],
      [2, 3],
      [3, 4],
      [2, 5],
      [4, 6],
    ],
  },
  {
    name: "Cassiopeia",
    stars: [
      { x: -0.48, y: 0.04, magnitude: 1.4 },
      { x: -0.24, y: 0.34, magnitude: 1.6 },
      { x: 0, y: 0.08, magnitude: 1.4 },
      { x: 0.24, y: 0.36, magnitude: 1.5 },
      { x: 0.48, y: 0.02, magnitude: 1.4 },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
    ],
  },
  {
    name: "Cygnus",
    stars: [
      { x: 0, y: -0.48, magnitude: 2.0 },
      { x: 0, y: 0, magnitude: 1.8 },
      { x: -0.42, y: 0.14, magnitude: 1.5 },
      { x: 0.44, y: 0.18, magnitude: 1.5 },
      { x: 0.02, y: 0.46, magnitude: 1.4 },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [1, 3],
      [1, 4],
    ],
  },
  {
    name: "Leo",
    stars: [
      { x: -0.28, y: 0.36, magnitude: 1.9 },
      { x: -0.46, y: 0.18, magnitude: 1.4 },
      { x: -0.22, y: -0.02, magnitude: 1.7 },
      { x: -0.34, y: -0.28, magnitude: 1.4 },
      { x: -0.48, y: -0.2, magnitude: 1.3 },
      { x: 0.16, y: -0.1, magnitude: 1.4 },
      { x: 0.48, y: -0.04, magnitude: 1.7 },
      { x: 0.18, y: 0.18, magnitude: 1.3 },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [2, 5],
      [5, 6],
      [6, 7],
      [7, 0],
    ],
  },
];

export const PAPER_BG_CONSTELLATION_NAMES: readonly string[] = CONSTELLATION_DEFINITIONS.map(
  (definition) => definition.name,
);

const CONSTELLATION_LAYOUTS: Record<number, readonly (readonly [number, number])[]> = {
  2: [
    [0.25, 0.3],
    [0.75, 0.7],
  ],
  3: [
    [0.22, 0.25],
    [0.78, 0.32],
    [0.5, 0.78],
  ],
  4: [
    [0.22, 0.25],
    [0.78, 0.22],
    [0.25, 0.75],
    [0.77, 0.78],
  ],
  5: [
    [0.2, 0.24],
    [0.8, 0.24],
    [0.5, 0.5],
    [0.24, 0.77],
    [0.78, 0.77],
  ],
};

export const PAPER_BG_DOT_COLORS = {
  idle: "#E4E4E7",
  active: "#A1A1AA",
} as const;

export const PAPER_BG_CONSTELLATION_RGB = "96, 165, 250";
export const PAPER_BG_TOKEN_PILL_RGB = "244, 244, 245";

export const PAPER_BG_TOKEN_COLORS: Record<CommitTokenTone, string> = {
  emerald: "5, 150, 105",
  orange: "194, 65, 12",
  slate: "82, 82, 91",
};

export interface PaperBackgroundPalette {
  readonly dotIdle: string;
  readonly dotActive: string;
  readonly constellationRgb: string;
  readonly constellationDeepRgb: string;
  readonly constellationGlowRgb: string;
  readonly starCoolRgb: string;
  readonly starAccentRgb: string;
  readonly shootingStarRgb: string;
  readonly tokenPillRgb: string;
  readonly tokenColors: Record<CommitTokenTone, string>;
}

/** Light palette uses the supplied metallic-blue header/CTA blues on paper. */
export const PAPER_BG_LIGHT_PALETTE: PaperBackgroundPalette = {
  dotIdle: PAPER_BG_DOT_COLORS.idle,
  dotActive: PAPER_BG_DOT_COLORS.active,
  constellationRgb: "37, 99, 235",
  constellationDeepRgb: "30, 58, 138",
  constellationGlowRgb: "96, 165, 250",
  starCoolRgb: "37, 99, 235",
  starAccentRgb: "96, 165, 250",
  shootingStarRgb: "59, 130, 246",
  tokenPillRgb: PAPER_BG_TOKEN_PILL_RGB,
  tokenColors: PAPER_BG_TOKEN_COLORS,
};

/** Dark palette keeps the metallic blue family with icy highlights. */
export const PAPER_BG_DARK_PALETTE: PaperBackgroundPalette = {
  dotIdle: "#595961",
  dotActive: "#f4f4f5",
  constellationRgb: "96, 165, 250",
  constellationDeepRgb: "37, 99, 235",
  constellationGlowRgb: "191, 219, 254",
  starCoolRgb: "219, 234, 254",
  starAccentRgb: "147, 197, 253",
  shootingStarRgb: "191, 219, 254",
  tokenPillRgb: "24, 24, 27",
  tokenColors: {
    emerald: "52, 211, 153",
    orange: "253, 186, 116",
    slate: "161, 161, 170",
  },
};

/** Pick the canvas palette for the active public theme. */
export function paperBackgroundPalette(theme: "light" | "dark"): PaperBackgroundPalette {
  return theme === "dark" ? PAPER_BG_DARK_PALETTE : PAPER_BG_LIGHT_PALETTE;
}

/** RGB triplet for a token tone within a specific palette. */
export function paletteTokenRgb(palette: PaperBackgroundPalette, tone: CommitTokenTone): string {
  return palette.tokenColors[tone];
}

export const PAPER_BG_TOKEN_LABELS: readonly CommitTokenLabel[] = [
  { text: "a4f9c", tone: "slate" },
  { text: "+14 -2", tone: "emerald" },
  { text: "PR #4821", tone: "orange" },
  { text: "main", tone: "slate" },
  { text: "✓ passed", tone: "emerald" },
  { text: "v0.6.4", tone: "slate" },
  { text: "7e3b1", tone: "slate" },
  { text: "git merge", tone: "orange" },
  { text: "+86 -12", tone: "emerald" },
  { text: "feat(core)", tone: "slate" },
  { text: "PR #4904", tone: "orange" },
  { text: "d92f0", tone: "slate" },
];

function finiteDimension(value: number): number {
  return Number.isFinite(value) ? Math.max(0, value) : 0;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Small deterministic PRNG (mulberry32) so star fields are reproducible. */
function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

/** Build the resting dot grid for a viewport-sized canvas. */
export function createBackgroundDots(width: number, height: number): BackgroundDot[] {
  const safeWidth = finiteDimension(width);
  const safeHeight = finiteDimension(height);
  const dots: BackgroundDot[] = [];
  for (let x = PAPER_BACKGROUND.dotStart; x < safeWidth; x += PAPER_BACKGROUND.dotStep) {
    for (let y = PAPER_BACKGROUND.dotStart; y < safeHeight; y += PAPER_BACKGROUND.dotStep) {
      dots.push({
        ox: x,
        oy: y,
        x,
        y,
        r: PAPER_BACKGROUND.dotRadius,
      });
    }
  }
  return dots;
}

/**
 * Build the metallic-blue star field shown in both themes: several
 * recognizable real constellations plus scattered field stars. Deterministic
 * for a given viewport and seed so resizing and reduced-motion frames stay
 * stable.
 */
export function createStarfield(
  width: number,
  height: number,
  seed: number = PAPER_BG_STARFIELD.seed,
): BackgroundStarfield {
  const safeWidth = finiteDimension(width);
  const safeHeight = finiteDimension(height);
  if (safeWidth <= 0 || safeHeight <= 0) return { stars: [], constellations: [] };
  const random = seededRandom(seed);
  const area = safeWidth * safeHeight;
  const scale = clamp(
    Math.min(safeWidth, safeHeight) * PAPER_BG_STARFIELD.constellationScaleViewport,
    PAPER_BG_STARFIELD.constellationScaleMin,
    PAPER_BG_STARFIELD.constellationScaleMax,
  );
  const paddingX = Math.min(safeWidth * 0.25, scale * 0.68 + 16);
  const paddingY = Math.min(safeHeight * 0.25, scale * 0.68 + 16);
  const groupCount = clamp(
    Math.round(area / PAPER_BG_STARFIELD.areaPerConstellation),
    PAPER_BG_STARFIELD.minConstellations,
    PAPER_BG_STARFIELD.maxConstellations,
  );
  const layout = CONSTELLATION_LAYOUTS[groupCount] ?? CONSTELLATION_LAYOUTS[4] ?? [];
  const definitionCount = CONSTELLATION_DEFINITIONS.length;
  const definitionStart = Math.floor(random() * definitionCount);
  const definitionStep = 1 + Math.floor(random() * Math.max(1, definitionCount - 1));
  const stars: BackgroundStar[] = [];
  const constellations: StarConstellation[] = [];

  for (let groupIndex = 0; groupIndex < groupCount; groupIndex += 1) {
    const anchor = layout[groupIndex];
    if (anchor === undefined || definitionCount === 0) continue;
    const definition =
      CONSTELLATION_DEFINITIONS[(definitionStart + groupIndex * definitionStep) % definitionCount];
    if (definition === undefined) continue;
    const centerX = clamp(
      anchor[0] * safeWidth + (random() - 0.5) * 24,
      paddingX,
      Math.max(paddingX, safeWidth - paddingX),
    );
    const centerY = clamp(
      anchor[1] * safeHeight + (random() - 0.5) * 24,
      paddingY,
      Math.max(paddingY, safeHeight - paddingY),
    );
    const rotation = (random() - 0.5) * 2 * PAPER_BG_STARFIELD.constellationRotation;
    const cos = Math.cos(rotation);
    const sin = Math.sin(rotation);
    const indices: number[] = [];
    for (const point of definition.stars) {
      const px = clamp(
        centerX + (point.x * cos - point.y * sin) * scale,
        8,
        Math.max(8, safeWidth - 8),
      );
      const py = clamp(
        centerY + (point.x * sin + point.y * cos) * scale,
        8,
        Math.max(8, safeHeight - 8),
      );
      const radius = clamp(
        PAPER_BG_STARFIELD.anchorRadiusMin +
          (clamp(point.magnitude, 1, 2) - 1) *
            (PAPER_BG_STARFIELD.anchorRadiusMax - PAPER_BG_STARFIELD.anchorRadiusMin) *
            0.78 +
          random() * 0.18,
        PAPER_BG_STARFIELD.anchorRadiusMin,
        PAPER_BG_STARFIELD.anchorRadiusMax,
      );
      indices.push(stars.length);
      stars.push({
        ox: px,
        oy: py,
        radius,
        baseAlpha: clamp(0.58 + point.magnitude * 0.15 + random() * 0.1, 0.7, 0.98),
        phase: random() * Math.PI * 2,
        twinkleSpeed:
          PAPER_BG_STARFIELD.twinkleMinSpeed +
          random() * (PAPER_BG_STARFIELD.twinkleMaxSpeed - PAPER_BG_STARFIELD.twinkleMinSpeed),
        accent: point.magnitude >= 1.7,
      });
    }
    constellations.push({
      name: definition.name,
      stars: indices,
      edges: definition.edges,
      phase: random() * Math.PI * 2,
    });
  }

  const totalTarget = clamp(
    Math.round(area / PAPER_BG_STARFIELD.areaPerStar),
    PAPER_BG_STARFIELD.minStars,
    PAPER_BG_STARFIELD.maxStars,
  );
  const fieldCount = Math.max(0, totalTarget - stars.length);
  for (let index = 0; index < fieldCount; index += 1) {
    stars.push({
      ox: 6 + random() * Math.max(0, safeWidth - 12),
      oy: 6 + random() * Math.max(0, safeHeight - 12),
      radius:
        PAPER_BG_STARFIELD.starRadiusMin +
        random() * (PAPER_BG_STARFIELD.starRadiusMax - PAPER_BG_STARFIELD.starRadiusMin),
      baseAlpha: 0.26 + random() * 0.5,
      phase: random() * Math.PI * 2,
      twinkleSpeed:
        PAPER_BG_STARFIELD.twinkleMinSpeed +
        random() * (PAPER_BG_STARFIELD.twinkleMaxSpeed - PAPER_BG_STARFIELD.twinkleMinSpeed),
      accent: random() < 0.18,
    });
  }

  return { stars, constellations };
}

/** Twinkling star opacity with an optional gentle pointer brightening. */
export function starOpacity(
  star: BackgroundStar,
  time: number,
  pointer?: PaperPoint | null,
): number {
  const twinkle = 0.74 + 0.26 * Math.sin(time * star.twinkleSpeed + star.phase);
  let alpha = star.baseAlpha * twinkle;
  if (pointer !== undefined && pointer !== null) {
    const distance = Math.hypot(pointer.x - star.ox, pointer.y - star.oy);
    if (distance < PAPER_BG_STARFIELD.pointerRadius) {
      alpha += (1 - distance / PAPER_BG_STARFIELD.pointerRadius) * PAPER_BG_STARFIELD.pointerBoost;
    }
  }
  return clamp(alpha, 0, 1);
}

export interface ConstellationStarMotion {
  /** Current animated position in CSS pixels. */
  readonly x: number;
  readonly y: number;
  /** 0..1 smooth proximity to the pointer. */
  readonly influence: number;
}

/** Smoothstep pointer proximity in 0..1 within the constellation radius. */
export function pointerInfluence(
  pointer: PaperPoint | null | undefined,
  x: number,
  y: number,
  radius: number = PAPER_BG_STARFIELD.constellationPointerRadius,
): number {
  if (pointer === null || pointer === undefined) return 0;
  if (!Number.isFinite(radius) || radius <= 0) return 0;
  const distance = Math.hypot(pointer.x - x, pointer.y - y);
  if (distance >= radius) return 0;
  const t = 1 - distance / radius;
  return t * t * (3 - 2 * t);
}

/**
 * Gentle constellation wobble around a star's rest position when the pointer
 * approaches. Far from the cursor the star stays put at its original anchor.
 */
export function constellationStarMotion(
  star: BackgroundStar,
  time: number,
  pointer: PaperPoint | null | undefined,
  phase: number = 0,
): ConstellationStarMotion {
  const influence = pointerInfluence(pointer, star.ox, star.oy);
  if (influence <= 0) return { x: star.ox, y: star.oy, influence: 0 };
  const motion = PAPER_BG_STARFIELD.constellationPointerMotion * influence;
  const driftX = Math.sin(time * 1.9 + phase) * 0.62 + Math.cos(time * 1.15 + phase * 0.6) * 0.38;
  const driftY =
    Math.cos(time * 1.65 + phase * 1.3) * 0.62 + Math.sin(time * 1.25 + phase * 0.8) * 0.38;
  return {
    x: star.ox + driftX * motion,
    y: star.oy + driftY * motion,
    influence,
  };
}

/** Breathing halo scale for bright constellation stars. */
export function starHaloScale(star: BackgroundStar, time: number): number {
  const wave = 0.5 + 0.5 * Math.sin(time * 0.9 + star.phase * 1.4);
  return PAPER_BG_STARFIELD.haloScale * (1 + (wave - 0.5) * PAPER_BG_STARFIELD.haloPulse);
}

/**
 * Pulsing alpha for constellation lines, kept within a subtle range. Pointer
 * influence speeds up the pulse and brightens the figure as a constellation
 * reacts to the cursor.
 */
export function constellationPulse(time: number, phase: number, influence: number = 0): number {
  const proximity = clamp(influence, 0, 1);
  const wave = 0.5 + 0.5 * Math.sin(time * (0.85 + proximity * 1.15) + phase);
  const alpha =
    PAPER_BG_STARFIELD.constellationAlpha *
    (1 - PAPER_BG_STARFIELD.constellationPulse + PAPER_BG_STARFIELD.constellationPulse * wave) *
    (1 + proximity * PAPER_BG_STARFIELD.constellationPointerBoost);
  return clamp(alpha, 0, 1);
}

/**
 * Occasional deterministic shooting star. Returns null outside each streak's
 * visible window so reduced-motion frames and most animation frames draw none.
 */
export function shootingStar(time: number, width: number, height: number): ShootingStar | null {
  const safeWidth = finiteDimension(width);
  const safeHeight = finiteDimension(height);
  if (safeWidth <= 0 || safeHeight <= 0 || !Number.isFinite(time) || time < 0) return null;
  const cycleIndex = Math.floor(time / PAPER_BG_SHOOTING_STAR.cycle);
  const local = time - cycleIndex * PAPER_BG_SHOOTING_STAR.cycle;
  if (local <= 0 || local >= PAPER_BG_SHOOTING_STAR.duration) return null;
  const random = seededRandom((PAPER_BG_STARFIELD.seed ^ ((cycleIndex + 1) * 2_654_435_761)) >>> 0);
  const direction = random() < 0.5 ? -1 : 1;
  const angle = 0.5 + random() * 0.28;
  const scale = clamp(Math.min(safeWidth, safeHeight) / 900, 0.7, 1.15);
  const length =
    (PAPER_BG_SHOOTING_STAR.minLength +
      random() * (PAPER_BG_SHOOTING_STAR.maxLength - PAPER_BG_SHOOTING_STAR.minLength)) *
    scale;
  const travel =
    Math.min(safeWidth, safeHeight) *
    (PAPER_BG_SHOOTING_STAR.minTravel +
      random() * (PAPER_BG_SHOOTING_STAR.maxTravel - PAPER_BG_SHOOTING_STAR.minTravel));
  const startX =
    direction > 0 ? safeWidth * (0.08 + random() * 0.42) : safeWidth * (0.5 + random() * 0.42);
  const startY = safeHeight * (0.06 + random() * 0.34);
  const dx = Math.cos(angle) * direction;
  const dy = Math.sin(angle);
  const progress = local / PAPER_BG_SHOOTING_STAR.duration;
  const bx = startX + dx * travel * progress;
  const by = startY + dy * travel * progress;
  const ax = bx - dx * length;
  const ay = by - dy * length;
  return {
    ax,
    ay,
    bx,
    by,
    progress,
    alpha: Math.sin(Math.PI * progress),
  };
}

/**
 * Move one dot toward its wave target, pushed away from the pointer when it is
 * close. The dot object is not mutated; the caller stores the returned frame.
 */
export function stepBackgroundDot(dot: BackgroundDot, mouse: PaperPoint, time: number): DotFrame {
  const dx = mouse.x - dot.ox;
  const dy = mouse.y - dot.oy;
  const distance = Math.hypot(dx, dy);

  const wave =
    Math.sin(
      time + dot.ox * PAPER_BACKGROUND.waveFrequency + dot.oy * PAPER_BACKGROUND.waveFrequency,
    ) * PAPER_BACKGROUND.waveAmplitude;
  let targetX = dot.ox;
  let targetY = dot.oy + wave;
  let highlighted = false;

  if (distance < PAPER_BACKGROUND.cursorRadius && distance > 1) {
    const push = (1 - distance / PAPER_BACKGROUND.cursorRadius) * PAPER_BACKGROUND.cursorPush;
    targetX -= (dx / distance) * push;
    targetY -= (dy / distance) * push;
    highlighted = true;
  }

  return {
    x: dot.x + (targetX - dot.x) * PAPER_BACKGROUND.dotEase,
    y: dot.y + (targetY - dot.y) * PAPER_BACKGROUND.dotEase,
    highlighted,
  };
}

/** Pair up nearby highlighted dots so the canvas can draw constellation lines. */
export function constellationLines(
  points: readonly PaperPoint[],
  maxDistance: number = PAPER_BACKGROUND.constellationDistance,
): ConstellationLine[] {
  const lines: ConstellationLine[] = [];
  const limit = Math.max(0, maxDistance);
  for (let first = 0; first < points.length; first += 1) {
    const a = points[first];
    if (a === undefined) continue;
    for (let second = first + 1; second < points.length; second += 1) {
      const b = points[second];
      if (b === undefined) continue;
      const distance = Math.hypot(a.x - b.x, a.y - b.y);
      if (distance >= limit) continue;
      lines.push({
        ax: a.x,
        ay: a.y,
        bx: b.x,
        by: b.y,
        alpha: (1 - distance / limit) * PAPER_BACKGROUND.constellationAlpha,
      });
    }
  }
  return lines;
}

/** Create drifting commit/PR tokens, reusing each label once. */
export function createCommitTokens(
  width: number,
  height: number,
  random: () => number = Math.random,
): CommitToken[] {
  const safeWidth = finiteDimension(width);
  const safeHeight = finiteDimension(height);
  const tokens: CommitToken[] = [];
  for (let index = 0; index < PAPER_BACKGROUND.tokenCount; index += 1) {
    const label = PAPER_BG_TOKEN_LABELS[index % PAPER_BG_TOKEN_LABELS.length];
    if (label === undefined) continue;
    tokens.push({
      x: random() * safeWidth,
      y: random() * safeHeight,
      vy: -(0.24 + random() * 0.24),
      swayPhase: random() * Math.PI * 2,
      swayAmp: 0.1 + random() * 0.14,
      text: label.text,
      tone: label.tone,
      alpha: 0.2 + random() * 0.14,
      pill: index % 4 === 0,
    });
  }
  return tokens;
}

/** Drift one token upward with a gentle sway, wrapping it to the bottom. */
export function stepCommitToken(
  token: CommitToken,
  width: number,
  height: number,
  time: number,
  random: () => number = Math.random,
): CommitToken {
  let x = token.x + Math.sin(time * 0.8 + token.swayPhase) * token.swayAmp;
  let y = token.y + token.vy;
  if (y < -PAPER_BACKGROUND.tokenWrapMargin) {
    y = finiteDimension(height) + PAPER_BACKGROUND.tokenWrapMargin;
    x = random() * finiteDimension(width);
  }
  return { ...token, x, y };
}

/** Tokens brighten slightly while the pointer is near them. */
export function commitTokenAlpha(token: CommitToken, mouse: PaperPoint): number {
  const distance = Math.hypot(mouse.x - token.x, mouse.y - token.y);
  const boost =
    distance < PAPER_BACKGROUND.tokenHoverRadius
      ? (1 - distance / PAPER_BACKGROUND.tokenHoverRadius) * PAPER_BACKGROUND.tokenHoverBoost
      : 0;
  return Math.min(PAPER_BACKGROUND.tokenAlphaMax, token.alpha + boost);
}

/** RGB triplet used in canvas `rgba(...)` strings for a token tone. */
export function tokenRgb(tone: CommitTokenTone): string {
  return PAPER_BG_TOKEN_COLORS[tone];
}
