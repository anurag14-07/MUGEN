import { describe, expect, it } from "vitest";
import {
  THEME_WAVE_DURATION_MS,
  themeWaveCoverRadius,
  themeWaveFrames,
  themeWavePolygon,
} from "./theme-wave";

function parsePoints(polygon: string): Array<{ x: number; y: number }> {
  const inner = polygon.slice("polygon(".length, -1);
  return inner.split(", ").map((pair) => {
    const [x, y] = pair.replace(/px/g, "").split(" ");
    return { x: Number(x), y: Number(y) };
  });
}

function radiiCenteredAt(
  points: ReadonlyArray<{ x: number; y: number }>,
  x: number,
  y: number,
): number[] {
  return points.map((point) => Math.hypot(point.x - x, point.y - y));
}

function average(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0) / values.length;
}

describe("themeWaveCoverRadius", () => {
  it("covers the furthest viewport corner from the origin", () => {
    const radius = themeWaveCoverRadius({ width: 1000, height: 600, x: 100, y: 50 });
    expect(radius).toBeGreaterThan(Math.hypot(900, 550));
  });

  it("clamps the origin into the viewport and handles invalid dimensions", () => {
    const clamped = themeWaveCoverRadius({ width: 400, height: 300, x: -500, y: 10_000 });
    expect(clamped).toBeGreaterThan(Math.hypot(400, 300));
    expect(themeWaveCoverRadius({ width: Number.NaN, height: -20, x: 5, y: 5 })).toBeGreaterThan(0);
  });
});

describe("themeWaveFrames", () => {
  const frames = themeWaveFrames({ width: 1280, height: 720, x: 1200, y: 48 });
  const coverRadius = themeWaveCoverRadius({ width: 1280, height: 720, x: 1200, y: 48 });

  it("returns ordered frames with an identical vertex count", () => {
    expect(frames.length).toBe(25);
    const counts = frames.map((frame) => parsePoints(frame).length);
    expect(new Set(counts)).toEqual(new Set([64]));
    for (const frame of frames) {
      expect(frame.startsWith("polygon(")).toBe(true);
      expect(frame.endsWith(")")).toBe(true);
    }
  });

  it("starts at a tiny point on the toggle and ends covering the viewport", () => {
    const first = parsePoints(frames[0] ?? "");
    for (const point of first) {
      expect(point.x).toBeCloseTo(1200, 1);
      expect(point.y).toBeCloseTo(48, 1);
    }

    const last = parsePoints(frames[frames.length - 1] ?? "");
    const radii = radiiCenteredAt(last, 1200, 48);
    const smallestRadius = Math.min(...radii);
    // The final frame is a clean regular polygon whose edges still clear every corner.
    expect(Math.max(...radii) - smallestRadius).toBeLessThan(0.02);
    const corners: ReadonlyArray<readonly [number, number]> = [
      [0, 0],
      [1280, 0],
      [0, 720],
      [1280, 720],
    ];
    for (const [cx, cy] of corners) {
      expect(Math.hypot(cx - 1200, cy - 48)).toBeLessThan(smallestRadius * Math.cos(Math.PI / 64));
    }
  });

  it("expands quickly from the toggle and decelerates into the edges", () => {
    const early = average(radiiCenteredAt(parsePoints(frames[6] ?? ""), 1200, 48)) / coverRadius;
    const late = average(radiiCenteredAt(parsePoints(frames[18] ?? ""), 1200, 48)) / coverRadius;
    const final = average(radiiCenteredAt(parsePoints(frames[24] ?? ""), 1200, 48)) / coverRadius;

    expect(early).toBeGreaterThan(0.35);
    expect(early).toBeLessThan(0.42);
    expect(late).toBeGreaterThan(0.87);
    expect(late).toBeLessThan(0.93);
    expect(final).toBeCloseTo(1, 2);
  });

  it("produces an irregular multi-harmonic wavefront instead of one regular sine lobe ring", () => {
    const earlyRadii = radiiCenteredAt(parsePoints(frames[3] ?? ""), 1200, 48);
    expect(Math.max(...earlyRadii) - Math.min(...earlyRadii)).toBeGreaterThan(0.5);

    const middle = parsePoints(frames[12] ?? "");
    const radii = radiiCenteredAt(middle, 1200, 48);
    expect(Math.max(...radii) - Math.min(...radii)).toBeGreaterThan(1);

    const peakAngles: number[] = [];
    for (let index = 0; index < radii.length; index += 1) {
      const previous = radii[(index - 1 + radii.length) % radii.length] ?? 0;
      const current = radii[index] ?? 0;
      const next = radii[(index + 1) % radii.length] ?? 0;
      if (current > previous && current >= next) {
        peakAngles.push((index / radii.length) * 360);
      }
    }
    expect(peakAngles.length).toBeGreaterThanOrEqual(6);

    const gaps = peakAngles.map((angle, index) => {
      const next = peakAngles[(index + 1) % peakAngles.length] ?? angle + 360;
      return (next - angle + 360) % 360;
    });
    const meanGap = 360 / peakAngles.length;
    const gapSpread = Math.sqrt(average(gaps.map((gap) => (gap - meanGap) ** 2)));
    // Evenly spaced harmonics have identical crest gaps; warped harmonics vary them.
    expect(gapSpread).toBeGreaterThan(6);
  });

  it("is deterministic and respects custom vertex/step counts with safe bounds", () => {
    const options = { width: 800, height: 600, x: 40, y: 30, vertices: 24, steps: 4 };
    expect(themeWaveFrames(options)).toEqual(themeWaveFrames(options));
    expect(themeWaveFrames(options)).toHaveLength(5);
    expect(parsePoints(themeWaveFrames(options)[2] ?? "")).toHaveLength(24);

    const tiny = themeWaveFrames({
      width: 800,
      height: 600,
      x: 40,
      y: 30,
      vertices: 1,
      steps: 0,
    });
    expect(tiny).toHaveLength(3);
    expect(parsePoints(tiny[0] ?? "")).toHaveLength(12);
  });

  it("exposes a single-frame polygon helper and a positive duration", () => {
    const polygon = themeWavePolygon({ x: 10, y: 20, radius: 100, progress: 0.5 });
    expect(parsePoints(polygon)).toHaveLength(64);
    expect(THEME_WAVE_DURATION_MS).toBeGreaterThan(300);
  });
});
