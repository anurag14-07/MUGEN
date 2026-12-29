"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { canvasPixelRatio } from "@/lib/net-field";
import {
  type BackgroundStarfield,
  type ConstellationStarMotion,
  constellationPulse,
  constellationStarMotion,
  createStarfield,
  PAPER_BG_STARFIELD,
  type PaperBackgroundPalette,
  type PaperPoint,
  paperBackgroundPalette,
  shootingStar,
  starHaloScale,
  starOpacity,
} from "@/lib/paper-background";
import { readDocumentTheme, subscribeTheme, type Theme } from "@/lib/theme";

const FRAME_TIME_STEP = 1 / 60;
const SKY_CLOUDS = [1, 2, 3, 4, 5, 6, 7] as const;

/**
 * Decorative background rendered on every route: a metallic-blue star field
 * with recognizable real constellations. In light mode, a blue sky with
 * clouds paints over the star field on every route; the clouds slide out/in
 * around the day-night theme switch, and the stars show at night.
 *
 * The canvas is fixed behind the page chrome and ignores pointer events, so it
 * never blocks links or forms. With `prefers-reduced-motion: reduce` it draws a
 * single static frame and skips animation and pointer listeners.
 */
export function PaperBackground() {
  const pathname = usePathname();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = (): void => setReduced(query.matches);
    apply();
    query.addEventListener("change", apply);
    return () => query.removeEventListener("change", apply);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas === null) return;
    const context = canvas.getContext("2d");
    if (context === null) return;
    const canvasElement: HTMLCanvasElement = canvas;
    const ctx: CanvasRenderingContext2D = context;

    const mouse: { x: number; y: number } = { x: 0, y: 0 };
    let pointerActive = false;
    let starfield: BackgroundStarfield = { stars: [], constellations: [] };
    let width = 1;
    let height = 1;
    let ratio = 1;
    let time = 0;
    let frame = 0;
    let theme: Theme = readDocumentTheme();
    let palette: PaperBackgroundPalette = paperBackgroundPalette(theme);
    const hideStars = (): boolean => theme === "light";

    function resize(): void {
      width = Math.max(1, Math.round(window.innerWidth));
      height = Math.max(1, Math.round(window.innerHeight));
      ratio = canvasPixelRatio(window.devicePixelRatio);
      canvasElement.width = Math.max(1, Math.round(width * ratio));
      canvasElement.height = Math.max(1, Math.round(height * ratio));
      starfield = createStarfield(width, height);
    }

    function drawConstellations(motions: readonly ConstellationStarMotion[]): void {
      ctx.lineCap = "round";
      for (const constellation of starfield.constellations) {
        let influence = 0;
        for (const index of constellation.stars) {
          const motion = motions[index];
          if (motion !== undefined && motion.influence > influence) influence = motion.influence;
        }
        const alpha = constellationPulse(time, constellation.phase, influence);
        const widthScale = 1 + influence * 0.35;
        for (const edge of constellation.edges) {
          const first = motions[constellation.stars[edge[0]] ?? -1];
          const second = motions[constellation.stars[edge[1]] ?? -1];
          if (first === undefined || second === undefined) continue;

          ctx.lineWidth = PAPER_BG_STARFIELD.constellationLineWidth * 2.6 * widthScale;
          ctx.strokeStyle = `rgba(${palette.constellationDeepRgb}, ${(alpha * 0.32).toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(first.x, first.y);
          ctx.lineTo(second.x, second.y);
          ctx.stroke();

          ctx.lineWidth = PAPER_BG_STARFIELD.constellationLineWidth * widthScale;
          ctx.strokeStyle = `rgba(${palette.constellationRgb}, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(first.x, first.y);
          ctx.lineTo(second.x, second.y);
          ctx.stroke();

          ctx.lineWidth = PAPER_BG_STARFIELD.constellationLineWidth * 0.55 * widthScale;
          ctx.strokeStyle = `rgba(${palette.constellationGlowRgb}, ${(alpha * 0.3).toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(first.x, first.y);
          ctx.lineTo(second.x, second.y);
          ctx.stroke();
        }
      }
    }

    function drawStars(
      motions: readonly ConstellationStarMotion[],
      activePointer: PaperPoint | null,
    ): void {
      for (let index = 0; index < starfield.stars.length; index += 1) {
        const star = starfield.stars[index];
        if (star === undefined) continue;
        const motion = motions[index] ?? {
          x: star.ox,
          y: star.oy,
          influence: 0,
        };
        const alpha = starOpacity(star, time, activePointer);
        const rgb = star.accent ? palette.starAccentRgb : palette.starCoolRgb;
        if (star.radius >= PAPER_BG_STARFIELD.anchorRadiusMin) {
          const haloScale = starHaloScale(star, time) * (1 + motion.influence * 0.45);
          ctx.fillStyle = `rgba(${palette.constellationGlowRgb}, ${(alpha * PAPER_BG_STARFIELD.haloAlpha * 1.4).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(motion.x, motion.y, star.radius * haloScale, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = `rgba(${palette.constellationGlowRgb}, ${(alpha * 0.26).toFixed(3)})`;
          ctx.lineWidth = 0.7;
          const glint = star.radius * (2.2 + haloScale * 0.45);
          ctx.beginPath();
          ctx.moveTo(motion.x - glint, motion.y);
          ctx.lineTo(motion.x + glint, motion.y);
          ctx.moveTo(motion.x, motion.y - glint);
          ctx.lineTo(motion.x, motion.y + glint);
          ctx.stroke();
        }
        ctx.fillStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(motion.x, motion.y, star.radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function drawShootingStar(): void {
      const streak = shootingStar(time, width, height);
      if (streak === null) return;
      const gradient = ctx.createLinearGradient(streak.ax, streak.ay, streak.bx, streak.by);
      gradient.addColorStop(0, `rgba(${palette.shootingStarRgb}, 0)`);
      gradient.addColorStop(
        0.7,
        `rgba(${palette.shootingStarRgb}, ${(streak.alpha * 0.45).toFixed(3)})`,
      );
      gradient.addColorStop(
        1,
        `rgba(${palette.constellationGlowRgb}, ${(streak.alpha * 0.95).toFixed(3)})`,
      );
      ctx.strokeStyle = gradient;
      ctx.lineWidth = 1.6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(streak.ax, streak.ay);
      ctx.lineTo(streak.bx, streak.by);
      ctx.stroke();

      ctx.fillStyle = `rgba(${palette.constellationGlowRgb}, ${streak.alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(streak.bx, streak.by, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    function draw(animate: boolean): void {
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, width, height);
      if (animate) {
        time += FRAME_TIME_STEP;
      } else {
        time = 0;
      }

      const activePointer = animate && pointerActive ? mouse : null;
      const motions = starfield.stars.map((star) =>
        constellationStarMotion(star, time, activePointer, star.phase),
      );
      drawConstellations(motions);
      drawStars(motions, activePointer);
      if (animate) drawShootingStar();
    }

    const queryMatchesReduced =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const animate = !(reduced || queryMatchesReduced);

    resize();
    mouse.x = width * 0.5;
    mouse.y = height * 0.5;

    if (!animate) {
      if (!hideStars()) draw(false);
      const handleStaticResize = (): void => {
        resize();
        mouse.x = width * 0.5;
        mouse.y = height * 0.5;
        if (!hideStars()) draw(false);
      };
      const unsubscribeTheme = subscribeTheme((nextTheme) => {
        theme = nextTheme;
        palette = paperBackgroundPalette(theme);
        if (!hideStars()) draw(false);
      });
      window.addEventListener("resize", handleStaticResize, { passive: true });
      return () => {
        unsubscribeTheme();
        window.removeEventListener("resize", handleStaticResize);
      };
    }

    const handleMove = (event: MouseEvent): void => {
      mouse.x = event.clientX;
      mouse.y = event.clientY;
      pointerActive = true;
    };
    const handleLeave = (event: MouseEvent): void => {
      if (event.relatedTarget === null) pointerActive = false;
    };
    const handleResize = (): void => {
      resize();
    };
    const tick = (): void => {
      // The day sky hides the star field in light mode; keep the last dark
      // frame for the lightening fade and stop drawing until night returns.
      if (!hideStars()) draw(true);
      frame = window.requestAnimationFrame(tick);
    };

    const unsubscribeTheme = subscribeTheme((nextTheme) => {
      theme = nextTheme;
      palette = paperBackgroundPalette(theme);
    });
    window.addEventListener("mousemove", handleMove, { passive: true });
    window.addEventListener("mouseout", handleLeave);
    window.addEventListener("resize", handleResize, { passive: true });
    frame = window.requestAnimationFrame(tick);

    return () => {
      unsubscribeTheme();
      window.cancelAnimationFrame(frame);
      window.removeEventListener("mousemove", handleMove);
      window.removeEventListener("mouseout", handleLeave);
      window.removeEventListener("resize", handleResize);
    };
  }, [reduced]);

  return (
    <div aria-hidden="true">
      <canvas id="paper-bg-canvas" className="paper-bg-canvas" ref={canvasRef} />
      <div className="home-sky">
        <div className="home-sky-gradient" />
        <div key={pathname} className="home-sky-clouds">
          {SKY_CLOUDS.map((cloud) => (
            <span key={cloud} className={`home-sky-cloud home-sky-cloud-${cloud}`}>
              <span className="home-sky-cloud-shape" />
            </span>
          ))}
        </div>
        <div className="home-sky-veil" />
      </div>
    </div>
  );
}
