"use client";

import Link from "next/link";
import { type ReactNode, useEffect, useRef, useState } from "react";
import type { RepoCardData } from "@/lib/data";
import { formatNumber, languageColorClass } from "@/lib/format";
import {
  canvasPixelRatio,
  createNetField,
  NET_CONSTELLATION_DISTANCE,
  NET_CONSTELLATION_MIN_RADIUS,
  type NetField,
  type NetPointer,
  netCardOffsets,
  netConstellationEdges,
  netFieldPalette,
  pointerFromClient,
  stepNetField,
} from "@/lib/net-field";
import { repoDetailHref } from "@/lib/repo-explorer";
import { readDocumentTheme, subscribeTheme } from "@/lib/theme";

export interface NetFieldStageProps {
  readonly repos: readonly RepoCardData[];
  readonly children?: ReactNode;
}

const POINTER_HIGHLIGHT = 190;
const MAX_CARDS = 6;
const MIN_NODES = 24;
const MAX_NODES = 64;
const AREA_PER_NODE = 24_000;
const NET_SEED = 20_261_221;

function nodeCount(width: number, height: number): number {
  return Math.max(MIN_NODES, Math.min(MAX_NODES, Math.round((width * height) / AREA_PER_NODE)));
}

/**
 * Cursor-reactive constellation stage for the home hero. A lightweight canvas
 * draws bright anchor stars with sparse constellation lines and quieter field
 * stars that swirl around the pointer; real repository cards (server-rendered
 * links) ride the same displacement field via CSSOM custom properties. With
 * `prefers-reduced-motion` the sky renders once, statically, and no pointer or
 * animation listeners are attached.
 */
export function NetFieldStage({ repos, children }: NetFieldStageProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cardRefs = useRef<(HTMLLIElement | null)[]>([]);
  const pointerRef = useRef<NetPointer | null>(null);
  const [reduced, setReduced] = useState(false);
  const cards = repos.slice(0, MAX_CARDS);

  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = (): void => setReduced(query.matches);
    apply();
    query.addEventListener("change", apply);
    return () => query.removeEventListener("change", apply);
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (stage === null || canvas === null) return;
    const context = canvas.getContext("2d");
    if (context === null) return;
    const stageElement: HTMLDivElement = stage;
    const canvasElement: HTMLCanvasElement = canvas;
    const ctx: CanvasRenderingContext2D = context;

    let width = 0;
    let height = 0;
    let ratio = 1;
    let field: NetField | null = null;
    let frame = 0;
    let last = 0;
    let cardCount = cards.length;
    let palette = netFieldPalette(readDocumentTheme());

    function applyCardOffsets(current: NetField): void {
      const offsets = netCardOffsets(current, cardCount);
      for (let index = 0; index < offsets.length; index += 1) {
        const element = cardRefs.current[index];
        const offset = offsets[index];
        if (element === null || element === undefined || offset === undefined) continue;
        element.style.setProperty("--card-dx", `${offset.dx.toFixed(2)}px`);
        element.style.setProperty("--card-dy", `${offset.dy.toFixed(2)}px`);
        element.style.setProperty("--card-rot", `${offset.rotate.toFixed(2)}deg`);
      }
    }

    function resetCardOffsets(): void {
      for (const element of cardRefs.current) {
        if (element === null || element === undefined) continue;
        element.style.removeProperty("--card-dx");
        element.style.removeProperty("--card-dy");
        element.style.removeProperty("--card-rot");
      }
    }

    function draw(current: NetField): void {
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const edges = netConstellationEdges(
        current,
        NET_CONSTELLATION_DISTANCE,
        NET_CONSTELLATION_MIN_RADIUS,
      );
      ctx.lineWidth = 1;
      ctx.lineCap = "round";
      for (const edge of edges) {
        const first = current.points[edge[0]];
        const second = current.points[edge[1]];
        if (first === undefined || second === undefined) continue;
        const distance = Math.hypot(first.x - second.x, first.y - second.y);
        const pulse = 0.72 + 0.28 * Math.sin(current.timeMs * 0.0016 + (edge[0] + edge[1]) * 0.7);
        const alpha =
          Math.max(0, 1 - distance / NET_CONSTELLATION_DISTANCE) * palette.edgeAlpha * 0.9 * pulse;
        ctx.strokeStyle = `rgba(${palette.edgeRgb}, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(first.x, first.y);
        ctx.lineTo(second.x, second.y);
        ctx.stroke();
      }

      const pointer = pointerRef.current;
      const pointerActive = pointer?.active === true;
      const px = pointerActive && pointer !== null ? pointer.x * width : 0;
      const py = pointerActive && pointer !== null ? pointer.y * height : 0;

      for (const point of current.points) {
        const anchor = point.radius >= NET_CONSTELLATION_MIN_RADIUS;
        const accent = anchor && point.id % 3 === 0;
        const twinkle = 0.78 + 0.22 * Math.sin(current.timeMs * 0.0018 + point.phase);
        const breathe = 0.5 + 0.5 * Math.sin(current.timeMs * 0.0022 + point.phase * 1.3);
        let rgb = accent ? palette.hoverRgb : palette.nodeRgb;
        let alpha = palette.nodeAlpha * (anchor ? Math.min(1, twinkle + 0.12) : twinkle * 0.82);
        let radius = anchor ? point.radius * 0.95 : point.radius * 0.78;
        if (pointerActive) {
          const distance = Math.hypot(point.x - px, point.y - py);
          if (distance < POINTER_HIGHLIGHT) {
            const strength = 1 - distance / POINTER_HIGHLIGHT;
            rgb = palette.hoverRgb;
            alpha = palette.hoverAlpha + strength * 0.55;
            radius = Math.max(radius, point.radius);
          }
        }
        if (anchor) {
          ctx.fillStyle = `rgba(${rgb}, ${(alpha * (0.1 + breathe * 0.05)).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(point.x, point.y, radius * (3.1 + breathe * 0.7), 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = `rgba(${palette.edgeRgb}, ${(alpha * 0.24).toFixed(3)})`;
          ctx.lineWidth = 0.7;
          const glint = radius * 3.2;
          ctx.beginPath();
          ctx.moveTo(point.x - glint, point.y);
          ctx.lineTo(point.x + glint, point.y);
          ctx.moveTo(point.x, point.y - glint);
          ctx.lineTo(point.x, point.y + glint);
          ctx.stroke();
        }
        ctx.fillStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(point.x, point.y, radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function resize(): void {
      const rect = stageElement.getBoundingClientRect();
      const nextWidth = Math.max(1, Math.round(rect.width));
      const nextHeight = Math.max(1, Math.round(rect.height));
      if (field !== null && nextWidth === width && nextHeight === height) return;
      width = nextWidth;
      height = nextHeight;
      ratio = canvasPixelRatio(window.devicePixelRatio);
      canvasElement.width = Math.max(1, Math.round(width * ratio));
      canvasElement.height = Math.max(1, Math.round(height * ratio));
      field = createNetField({
        width,
        height,
        count: nodeCount(width, height),
        seed: NET_SEED,
      });
      draw(field);
      applyCardOffsets(field);
    }

    cardCount = cards.length;
    resize();

    const observer =
      typeof ResizeObserver === "function" ? new ResizeObserver(() => resize()) : null;
    observer?.observe(stageElement);
    window.addEventListener("resize", resize);

    const unsubscribeTheme = subscribeTheme((theme) => {
      palette = netFieldPalette(theme);
      if (field !== null) draw(field);
    });

    const queryMatchesReduced =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || queryMatchesReduced) {
      resetCardOffsets();
      if (field !== null) draw(field);
      return () => {
        unsubscribeTheme();
        observer?.disconnect();
        window.removeEventListener("resize", resize);
      };
    }

    const handleMove = (event: PointerEvent): void => {
      if (event.pointerType === "touch") return;
      const rect = stageElement.getBoundingClientRect();
      pointerRef.current = pointerFromClient({
        clientX: event.clientX,
        clientY: event.clientY,
        left: rect.left,
        top: rect.top,
        width: rect.width,
        height: rect.height,
      });
    };
    const clearPointer = (): void => {
      pointerRef.current = null;
    };

    window.addEventListener("pointermove", handleMove, { passive: true });
    window.addEventListener("pointerleave", clearPointer, { passive: true });
    window.addEventListener("blur", clearPointer);

    const tick = (now: number): void => {
      if (field === null) return;
      const dt = last === 0 ? 16.67 : now - last;
      last = now;
      field = stepNetField(field, { pointer: pointerRef.current, dtMs: dt });
      draw(field);
      applyCardOffsets(field);
      frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);

    return () => {
      unsubscribeTheme();
      window.cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerleave", clearPointer);
      window.removeEventListener("blur", clearPointer);
      window.removeEventListener("resize", resize);
      observer?.disconnect();
      resetCardOffsets();
    };
  }, [cards.length, reduced]);

  return (
    <div className="home-net" ref={stageRef}>
      <div aria-hidden="true">
        <canvas className="home-net-canvas" ref={canvasRef} />
      </div>
      <ul className="home-net-cards" aria-label="Featured repositories">
        {cards.map((repo, index) => (
          <li
            key={repo.id}
            className={`home-net-card-slot home-net-card-slot-${index + 1}`}
            ref={(element) => {
              cardRefs.current[index] = element;
            }}
          >
            <Link className="home-net-card" href={repoDetailHref(repo.fullName)}>
              <span className="home-net-card-head">
                <span className="home-net-card-name mono">
                  {repo.owner}/{repo.name}
                </span>
                <span className="home-net-card-stars mono">
                  <span aria-hidden="true">★</span> {formatNumber(repo.stars)}
                </span>
              </span>
              <span className="home-net-card-summary">
                {repo.summary ?? repo.description ?? "Hand-reviewed open-source repository."}
              </span>
              <span className="home-net-card-meta mono">
                <span
                  className={`paper-lang-dot ${languageColorClass(repo.primaryLanguage)}`}
                  aria-hidden="true"
                />
                {repo.primaryLanguage ?? "Other"}
                {repo.beginnerIssueCount > 0 ? (
                  <> · {formatNumber(repo.beginnerIssueCount)} good first issues</>
                ) : null}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {children}
    </div>
  );
}
