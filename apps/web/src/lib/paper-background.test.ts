import { describe, expect, it } from "vitest";
import {
  type CommitToken,
  commitTokenAlpha,
  constellationLines,
  constellationPulse,
  constellationStarMotion,
  createBackgroundDots,
  createCommitTokens,
  createStarfield,
  PAPER_BACKGROUND,
  PAPER_BG_CONSTELLATION_NAMES,
  PAPER_BG_CONSTELLATION_RGB,
  PAPER_BG_DARK_PALETTE,
  PAPER_BG_LIGHT_PALETTE,
  PAPER_BG_SHOOTING_STAR,
  PAPER_BG_STARFIELD,
  PAPER_BG_TOKEN_LABELS,
  paletteTokenRgb,
  paperBackgroundPalette,
  pointerInfluence,
  shootingStar,
  starHaloScale,
  starOpacity,
  stepBackgroundDot,
  stepCommitToken,
  tokenRgb,
} from "./paper-background";

describe("createBackgroundDots", () => {
  it("lays out the 36px grid starting 18px in from each edge", () => {
    const dots = createBackgroundDots(100, 80);
    expect(dots).toHaveLength(6);
    expect(dots[0]).toEqual({ ox: 18, oy: 18, x: 18, y: 18, r: 1.3 });
    expect(dots.map((dot) => dot.ox)).toEqual([18, 18, 54, 54, 90, 90]);
    expect(dots.map((dot) => dot.oy)).toEqual([18, 54, 18, 54, 18, 54]);
  });

  it("returns no dots for empty or invalid dimensions", () => {
    expect(createBackgroundDots(0, 500)).toEqual([]);
    expect(createBackgroundDots(500, -10)).toEqual([]);
    expect(createBackgroundDots(Number.NaN, Number.POSITIVE_INFINITY)).toEqual([]);
    expect(createBackgroundDots(18, 18)).toEqual([]);
  });
});

describe("stepBackgroundDot", () => {
  const dot = { ox: 100, oy: 100, x: 100, y: 100, r: 1.3 };

  it("pushes dots away from a nearby pointer and highlights them", () => {
    const first = stepBackgroundDot(dot, { x: 110, y: 100 }, 0);
    expect(first.highlighted).toBe(true);
    expect(first.x).toBeCloseTo(98.96, 2);
    expect(first.x).toBeLessThan(100);
    expect(first.y).toBeGreaterThan(100);
    expect(dot.x).toBe(100);

    let current = dot;
    for (let frame = 0; frame < 60; frame += 1) {
      const next = stepBackgroundDot(current, { x: 110, y: 100 }, 0);
      current = { ...dot, x: next.x, y: next.y };
    }
    expect(current.x).toBeLessThan(94);
    expect(current.y).toBeGreaterThan(100.1);
  });

  it("leaves dots alone at the exact pointer position and when the pointer is far", () => {
    const onPointer = stepBackgroundDot(dot, { x: 100, y: 100 }, 0);
    expect(onPointer.highlighted).toBe(false);
    expect(onPointer.x).toBe(100);

    const far = stepBackgroundDot(dot, { x: 1000, y: 1000 }, 0);
    expect(far.highlighted).toBe(false);
    expect(far.x).toBe(100);
    expect(far.y).toBeCloseTo(100.024, 2);
  });
});

describe("constellationLines", () => {
  it("connects nearby dots with distance-scaled alpha", () => {
    const lines = constellationLines(
      [
        { x: 0, y: 0 },
        { x: 10, y: 0 },
        { x: 100, y: 0 },
      ],
      56,
    );
    expect(lines).toHaveLength(1);
    expect(lines[0]).toEqual({
      ax: 0,
      ay: 0,
      bx: 10,
      by: 0,
      alpha: (1 - 10 / 56) * PAPER_BACKGROUND.constellationAlpha,
    });
  });

  it("handles dense clusters, empty input and a zero distance limit", () => {
    const cluster = constellationLines(
      [
        { x: 0, y: 0 },
        { x: 10, y: 0 },
        { x: 0, y: 20 },
      ],
      56,
    );
    expect(cluster).toHaveLength(3);
    expect(constellationLines([], 56)).toEqual([]);
    expect(constellationLines([{ x: 0, y: 0 }], 56)).toEqual([]);
    expect(
      constellationLines(
        [
          { x: 0, y: 0 },
          { x: 0, y: 0 },
        ],
        0,
      ),
    ).toEqual([]);
  });
});

describe("createStarfield", () => {
  it("builds a deterministic metallic-blue sky from real constellations", () => {
    const first = createStarfield(1280, 900);
    const second = createStarfield(1280, 900);
    const other = createStarfield(1280, 900, PAPER_BG_STARFIELD.seed + 1);

    expect(first).toEqual(second);
    expect(first).not.toEqual(other);
    expect(PAPER_BG_CONSTELLATION_NAMES).toEqual([
      "Ursa Major",
      "Orion",
      "Cassiopeia",
      "Cygnus",
      "Leo",
    ]);
    expect(first.constellations.length).toBeGreaterThanOrEqual(
      PAPER_BG_STARFIELD.minConstellations,
    );
    expect(first.constellations.length).toBeLessThanOrEqual(PAPER_BG_STARFIELD.maxConstellations);
    expect(first.stars.length).toBeGreaterThan(20);
    expect(first.stars.length).toBeLessThanOrEqual(PAPER_BG_STARFIELD.maxStars);
    for (const star of first.stars) {
      expect(star.ox).toBeGreaterThanOrEqual(6);
      expect(star.ox).toBeLessThanOrEqual(1280 - 6);
      expect(star.oy).toBeGreaterThanOrEqual(6);
      expect(star.oy).toBeLessThanOrEqual(900 - 6);
      expect(star.radius).toBeGreaterThanOrEqual(PAPER_BG_STARFIELD.starRadiusMin);
      expect(star.radius).toBeLessThanOrEqual(PAPER_BG_STARFIELD.anchorRadiusMax);
      expect(typeof star.accent).toBe("boolean");
    }
    const names = first.constellations.map((constellation) => constellation.name);
    expect(new Set(names).size).toBe(names.length);
    for (const constellation of first.constellations) {
      expect(PAPER_BG_CONSTELLATION_NAMES).toContain(constellation.name);
      expect(constellation.stars.length).toBeGreaterThanOrEqual(5);
      expect(constellation.edges.length).toBeGreaterThan(0);
      for (const index of constellation.stars) {
        expect(first.stars[index]).toBeDefined();
      }
      for (const [from, to] of constellation.edges) {
        expect(constellation.stars[from]).toBeDefined();
        expect(constellation.stars[to]).toBeDefined();
        expect(from).not.toBe(to);
      }
      expect(constellation.phase).toBeGreaterThanOrEqual(0);
      expect(constellation.phase).toBeLessThanOrEqual(Math.PI * 2);
    }
  });

  it("uses Orion's recognizable belt and shoulders when Orion is present", () => {
    for (let seed = 1; seed <= 60; seed += 1) {
      const field = createStarfield(1600, 1000, seed);
      const orion = field.constellations.find((constellation) => constellation.name === "Orion");
      if (orion === undefined) continue;
      expect(orion.stars).toHaveLength(7);
      expect(orion.edges).toContainEqual([2, 3]);
      expect(orion.edges).toContainEqual([3, 4]);
      const shoulder = field.stars[orion.stars[0] ?? -1];
      const foot = field.stars[orion.stars[6] ?? -1];
      if (shoulder === undefined || foot === undefined) throw new Error("missing Orion stars");
      expect(foot.oy).toBeGreaterThan(shoulder.oy);
      return;
    }
    throw new Error("expected Orion to appear for at least one seed");
  });

  it("handles degenerate dimensions without producing stars", () => {
    expect(createStarfield(0, 500)).toEqual({ stars: [], constellations: [] });
    expect(createStarfield(500, -10)).toEqual({ stars: [], constellations: [] });
    expect(createStarfield(Number.NaN, Number.POSITIVE_INFINITY)).toEqual({
      stars: [],
      constellations: [],
    });
  });

  it("twinkles within bounds and brightens slightly near the pointer", () => {
    const field = createStarfield(1280, 900);
    const star = field.stars[0];
    if (star === undefined) throw new Error("missing star");
    const plain = starOpacity(star, 0);
    const far = starOpacity(star, 0, { x: 10_000, y: 10_000 });
    const near = starOpacity(star, 0, { x: star.ox, y: star.oy });
    expect(plain).toBe(far);
    expect(near).toBeGreaterThan(far);
    expect(near).toBeLessThanOrEqual(1);
    expect(starOpacity(star, 1.3)).toBeGreaterThanOrEqual(0);
    expect(starOpacity(star, 1.3)).toBeLessThanOrEqual(1);
    expect(starHaloScale(star, 0)).not.toBe(starHaloScale(star, 1.2));
    expect(starHaloScale(star, 0)).toBeGreaterThan(0);
  });

  it("pulses constellation lines within the tuned alpha band", () => {
    const low = constellationPulse(0, 0);
    const high = constellationPulse(Math.PI / 2 / 0.85, 0);
    expect(low).toBeGreaterThan(0);
    expect(high).toBeGreaterThan(low);
    expect(high).toBeLessThanOrEqual(PAPER_BG_STARFIELD.constellationAlpha);
    expect(constellationPulse(0, 0)).toBe(low);
  });

  it("computes smoothstep pointer influence that stays zero outside the radius", () => {
    expect(pointerInfluence(null, 100, 100)).toBe(0);
    expect(pointerInfluence(undefined, 100, 100)).toBe(0);
    expect(pointerInfluence({ x: 100, y: 100 }, 100, 100)).toBe(1);
    expect(pointerInfluence({ x: 500, y: 500 }, 100, 100)).toBe(0);
    expect(pointerInfluence({ x: 100, y: 100 }, 100, 100, 0)).toBe(0);
    expect(pointerInfluence({ x: 100, y: 100 }, 100, 100, Number.NaN)).toBe(0);
    const radius = PAPER_BG_STARFIELD.constellationPointerRadius;
    const far = pointerInfluence({ x: 0, y: 0 }, radius * 0.9, 0);
    const near = pointerInfluence({ x: 0, y: 0 }, radius * 0.1, 0);
    expect(far).toBeGreaterThan(0);
    expect(near).toBeGreaterThan(far);
    expect(near).toBeLessThanOrEqual(1);
    const midpoint = pointerInfluence({ x: 0, y: 0 }, radius * 0.5, 0);
    expect(midpoint).toBeCloseTo(0.5, 6);
  });

  it("keeps constellation stars at rest until the cursor approaches, then wobbles gently", () => {
    const field = createStarfield(1280, 900);
    const star = field.stars[0];
    if (star === undefined) throw new Error("missing star");
    const far = constellationStarMotion(star, 1.7, { x: 10_000, y: 10_000 }, star.phase);
    expect(far).toEqual({ x: star.ox, y: star.oy, influence: 0 });
    const noPointer = constellationStarMotion(star, 1.7, null, star.phase);
    expect(noPointer).toEqual({ x: star.ox, y: star.oy, influence: 0 });

    const near = constellationStarMotion(star, 1.7, { x: star.ox, y: star.oy }, star.phase);
    expect(near.influence).toBe(1);
    expect(near.x).not.toBe(star.ox);
    expect(near.y).not.toBe(star.oy);
    expect(Math.hypot(near.x - star.ox, near.y - star.oy)).toBeLessThanOrEqual(
      PAPER_BG_STARFIELD.constellationPointerMotion + 1e-9,
    );
    expect(constellationStarMotion(star, 1.7, { x: star.ox, y: star.oy }, star.phase)).toEqual(
      near,
    );
  });

  it("brightens and quickens the constellation pulse as the pointer gets closer", () => {
    const idle = constellationPulse(0, 0, 0);
    const hovered = constellationPulse(0, 0, 1);
    expect(hovered).toBeGreaterThan(idle);
    expect(hovered).toBeLessThanOrEqual(1);
    expect(constellationPulse(0, 0, -3)).toBe(idle);
    const at = 1.234;
    const idleAt = constellationPulse(at, 0, 0);
    const boostedAt = constellationPulse(at, 0, 1);
    expect(boostedAt).not.toBeCloseTo(
      idleAt * (1 + PAPER_BG_STARFIELD.constellationPointerBoost),
      6,
    );
  });

  it("schedules deterministic shooting stars only inside their window", () => {
    expect(shootingStar(0, 1280, 900)).toBeNull();
    expect(shootingStar(PAPER_BG_SHOOTING_STAR.cycle / 2, 1280, 900)).toBeNull();
    expect(shootingStar(1, 0, 900)).toBeNull();
    expect(shootingStar(Number.NaN, 1280, 900)).toBeNull();

    const mid = shootingStar(PAPER_BG_SHOOTING_STAR.duration / 2, 1280, 900);
    const repeat = shootingStar(PAPER_BG_SHOOTING_STAR.duration / 2, 1280, 900);
    const nextCycle = shootingStar(
      PAPER_BG_SHOOTING_STAR.cycle + PAPER_BG_SHOOTING_STAR.duration / 2,
      1280,
      900,
    );
    expect(mid).not.toBeNull();
    expect(mid).toEqual(repeat);
    expect(nextCycle).not.toBeNull();
    if (mid === null) throw new Error("expected a shooting star");
    expect(mid.progress).toBeCloseTo(0.5, 6);
    expect(mid.alpha).toBeCloseTo(1, 6);
    for (const value of [mid.ax, mid.ay, mid.bx, mid.by]) {
      expect(Number.isFinite(value)).toBe(true);
    }
    expect(Math.hypot(mid.bx - mid.ax, mid.by - mid.ay)).toBeGreaterThan(10);
  });
});

describe("createCommitTokens", () => {
  it("creates twelve tokens cycling labels, tones and pill flags", () => {
    const tokens = createCommitTokens(1000, 500, () => 0.5);
    expect(tokens).toHaveLength(PAPER_BACKGROUND.tokenCount);
    expect(new Set(tokens.map((token) => token.text)).size).toBe(PAPER_BG_TOKEN_LABELS.length);
    expect(tokens[0]).toEqual({
      x: 500,
      y: 250,
      vy: -0.36,
      swayPhase: Math.PI,
      swayAmp: 0.17,
      text: "a4f9c",
      tone: "slate",
      alpha: 0.27,
      pill: true,
    });
    expect(tokens[1]?.text).toBe("+14 -2");
    expect(tokens[1]?.tone).toBe("emerald");
    expect(tokens[1]?.pill).toBe(false);
    expect(tokens[2]?.text).toBe("PR #4821");
    expect(tokens[2]?.tone).toBe("orange");
    expect(tokens[2]?.pill).toBe(false);
    expect(tokens[4]?.text).toBe("✓ passed");
    expect(tokens[4]?.tone).toBe("emerald");
    expect(tokens[4]?.pill).toBe(true);
  });

  it("keeps tokens inside degenerate viewports", () => {
    const tokens = createCommitTokens(Number.NaN, -20, () => 0.5);
    expect(tokens).toHaveLength(12);
    for (const token of tokens) {
      expect(token.x).toBe(0);
      expect(token.y).toBe(0);
    }
  });
});

describe("stepCommitToken", () => {
  const token: CommitToken = {
    x: 100,
    y: 50,
    vy: -0.3,
    swayPhase: Math.PI / 2,
    swayAmp: 0.2,
    text: "main",
    tone: "slate",
    alpha: 0.3,
    pill: false,
  };

  it("drifts upward while swaying horizontally", () => {
    const next = stepCommitToken(token, 1000, 500, 0, () => 0.25);
    expect(next.x).toBeCloseTo(100.2, 6);
    expect(next.y).toBeCloseTo(49.7, 6);
    expect(token.x).toBe(100);
    expect(token.y).toBe(50);
  });

  it("wraps tokens above the top edge back to the bottom", () => {
    const next = stepCommitToken({ ...token, y: -23.8 }, 1000, 500, 0, () => 0.25);
    expect(next.y).toBe(524);
    expect(next.x).toBe(250);
    expect(stepCommitToken({ ...token, y: -23 }, 1000, 500, 0, () => 0.25).y).toBeCloseTo(-23.3, 6);
  });
});

describe("token appearance with CSP-safe fonts", () => {
  const token: CommitToken = {
    x: 100,
    y: 100,
    vy: -0.3,
    swayPhase: 0,
    swayAmp: 0.1,
    text: "main",
    tone: "slate",
    alpha: 0.3,
    pill: false,
  };

  it("boosts nearby token alpha and caps it", () => {
    expect(commitTokenAlpha(token, { x: 100, y: 100 })).toBeCloseTo(0.55, 6);
    expect(commitTokenAlpha(token, { x: 125, y: 100 })).toBeCloseTo(0.3 + (1 - 25 / 150) * 0.25, 6);
    expect(commitTokenAlpha({ ...token, alpha: 0.7 }, { x: 100, y: 100 })).toBe(0.75);
    expect(commitTokenAlpha(token, { x: 1000, y: 1000 })).toBe(0.3);
  });

  it("maps each tone to its RGB triplet", () => {
    expect(tokenRgb("emerald")).toBe("5, 150, 105");
    expect(tokenRgb("orange")).toBe("194, 65, 12");
    expect(tokenRgb("slate")).toBe("82, 82, 91");
  });

  it("uses a local system monospace stack instead of a CDN font", () => {
    expect(PAPER_BACKGROUND.tokenFont).toContain("ui-monospace");
    expect(PAPER_BACKGROUND.tokenFont).not.toContain("IBM Plex");
  });
});

describe("paperBackgroundPalette", () => {
  it("uses the metallic-blue reference family in light mode", () => {
    expect(paperBackgroundPalette("light")).toBe(PAPER_BG_LIGHT_PALETTE);
    expect(PAPER_BG_CONSTELLATION_RGB).toBe("96, 165, 250");
    expect(PAPER_BG_LIGHT_PALETTE.constellationRgb).toBe("37, 99, 235");
    expect(PAPER_BG_LIGHT_PALETTE.constellationDeepRgb).toBe("30, 58, 138");
    expect(PAPER_BG_LIGHT_PALETTE.constellationGlowRgb).toBe("96, 165, 250");
    expect(PAPER_BG_LIGHT_PALETTE.starCoolRgb).toBe("37, 99, 235");
    expect(PAPER_BG_LIGHT_PALETTE.starAccentRgb).toBe("96, 165, 250");
    expect(PAPER_BG_LIGHT_PALETTE.shootingStarRgb).toBe("59, 130, 246");
    expect(PAPER_BG_LIGHT_PALETTE.dotIdle).toBe("#E4E4E7");
    expect(paletteTokenRgb(PAPER_BG_LIGHT_PALETTE, "emerald")).toBe("5, 150, 105");
  });

  it("uses a distinct icy metallic-blue dark palette", () => {
    expect(paperBackgroundPalette("dark")).toBe(PAPER_BG_DARK_PALETTE);
    expect(PAPER_BG_DARK_PALETTE.constellationRgb).toBe("96, 165, 250");
    expect(PAPER_BG_DARK_PALETTE.constellationDeepRgb).toBe("37, 99, 235");
    expect(PAPER_BG_DARK_PALETTE.constellationGlowRgb).toBe("191, 219, 254");
    expect(PAPER_BG_DARK_PALETTE.starCoolRgb).toBe("219, 234, 254");
    expect(PAPER_BG_DARK_PALETTE.starAccentRgb).toBe("147, 197, 253");
    expect(PAPER_BG_DARK_PALETTE.shootingStarRgb).toBe("191, 219, 254");
    expect(PAPER_BG_DARK_PALETTE.dotIdle).not.toBe(PAPER_BG_LIGHT_PALETTE.dotIdle);
    expect(paletteTokenRgb(PAPER_BG_DARK_PALETTE, "slate")).not.toBe(
      paletteTokenRgb(PAPER_BG_LIGHT_PALETTE, "slate"),
    );
  });

  it("keeps dark-mode idle dots dimmer and calmer than highlighted dots", () => {
    expect(PAPER_BG_DARK_PALETTE.dotIdle).toBe("#595961");
    expect(PAPER_BG_DARK_PALETTE.dotIdle).not.toBe(PAPER_BG_DARK_PALETTE.dotActive);
  });
});
