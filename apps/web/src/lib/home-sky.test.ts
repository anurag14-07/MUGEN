import { describe, expect, it } from "vitest";
import { HOME_SKY_TIMING, homeSkyCues } from "./home-sky";

describe("home sky transition cues", () => {
  it("slides clouds out, dims, reveals stars and commits dark before the stars finish", () => {
    const cues = homeSkyCues("dark");
    expect(cues.map((cue) => cue.phase)).toEqual(["clouds-out", "dim", "stars-in", null]);
    expect(cues.map((cue) => cue.atMs)).toEqual([
      0,
      HOME_SKY_TIMING.cloudsOutMs,
      HOME_SKY_TIMING.cloudsOutMs + HOME_SKY_TIMING.dimMs,
      HOME_SKY_TIMING.cloudsOutMs + HOME_SKY_TIMING.dimMs + HOME_SKY_TIMING.starsInMs,
    ]);
    expect(cues.find((cue) => cue.commitTheme !== undefined)?.phase).toBe("stars-in");
    expect(cues.find((cue) => cue.commitTheme !== undefined)?.commitTheme).toBe("dark");
  });

  it("brings clouds in first, lightens the sky, then commits light once fully light", () => {
    const cues = homeSkyCues("light");
    expect(cues.map((cue) => cue.phase)).toEqual(["clouds-in", "lighten", null]);
    expect(cues.map((cue) => cue.atMs)).toEqual([
      0,
      HOME_SKY_TIMING.cloudsInMs,
      HOME_SKY_TIMING.cloudsInMs + HOME_SKY_TIMING.lightenMs,
    ]);
    const commitCue = cues.find((cue) => cue.commitTheme !== undefined);
    expect(commitCue?.phase).toBeNull();
    expect(commitCue?.commitTheme).toBe("light");
  });

  it("keeps cue times strictly increasing and the full switch within 2 seconds", () => {
    for (const target of ["dark", "light"] as const) {
      const cues = homeSkyCues(target);
      for (let index = 1; index < cues.length; index += 1) {
        expect(cues[index]?.atMs).toBeGreaterThan(cues[index - 1]?.atMs ?? -1);
      }
      expect(cues[cues.length - 1]?.atMs).toBeLessThan(2000);
    }
  });
});
