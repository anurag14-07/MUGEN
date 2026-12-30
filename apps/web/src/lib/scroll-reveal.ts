/**
 * Pure planning and lifecycle helpers for scroll-triggered reveal animations.
 * Kept outside React so the rules can be unit-tested without a DOM.
 */

export type RevealFrom = "down" | "left" | "up" | "right";

export interface RevealWordPlanItem {
  readonly word: string;
  readonly from: RevealFrom;
  readonly delay: number;
}

export const REVEAL_DIRECTIONS: readonly RevealFrom[] = ["down", "left", "up", "right"] as const;
export const REVEAL_DELAY_STEPS = 8;

/**
 * IntersectionObserver options for reveal targets. Threshold must stay at 0:
 * a fractional threshold is a fraction of the target's own area, so a section
 * taller than the viewport (for example the admin discovery list) can never
 * satisfy it and stays hidden at opacity 0 forever.
 */
export const REVEAL_OBSERVER_ROOT_MARGIN = "0px 0px -12% 0px";
export const REVEAL_OBSERVER_THRESHOLD = 0;

/** Splits text into words with deterministic entrance directions and stagger slots. */
export function revealWordPlan(text: string, start = 0): RevealWordPlanItem[] {
  const offset = Number.isFinite(start) ? Math.max(0, Math.trunc(start)) : 0;
  return text
    .trim()
    .split(/\s+/)
    .filter((word) => word.length > 0)
    .map((word, index) => {
      const slot = offset + index;
      return {
        word,
        from: REVEAL_DIRECTIONS[slot % REVEAL_DIRECTIONS.length] ?? "down",
        delay: slot % REVEAL_DELAY_STEPS,
      };
    });
}

export interface RevealTarget {
  dataset: { revealed?: string };
}

export interface RevealRoot {
  dataset: { scrollMotion?: string };
}

export interface RevealObserver<T extends RevealTarget = RevealTarget> {
  observe(target: T): void;
  unobserve(target: T): void;
  disconnect(): void;
}

export interface InitScrollRevealOptions<T extends RevealTarget> {
  readonly root: RevealRoot;
  readonly targets: readonly T[];
  readonly reducedMotion: boolean;
  readonly createObserver?: (onIntersect: (target: T) => void) => RevealObserver<T> | null;
  /**
   * Watches for `[data-reveal]` nodes inserted after mount (streamed Suspense
   * content, client-side filter/tab updates). Calls `onAdded` with new targets
   * and returns a cleanup callback, or null when watching is unavailable.
   */
  readonly watchAdded?: (onAdded: (targets: readonly T[]) => void) => (() => void) | null;
}

/**
 * Marks the document as motion-ready, observes pending `[data-reveal]` nodes
 * and reveals each one as it enters the viewport. Under reduced motion, or
 * when no IntersectionObserver is available, everything is shown immediately.
 * When a watcher is supplied, nodes added after mount are observed too. Returns
 * a cleanup function that disconnects and removes the ready flag.
 */
export function initScrollReveal<T extends RevealTarget>({
  root,
  targets,
  reducedMotion,
  createObserver,
  watchAdded,
}: InitScrollRevealOptions<T>): () => void {
  root.dataset.scrollMotion = "ready";
  const pending = targets.filter((target) => target.dataset.revealed !== "true");
  const revealAll = (items: readonly T[]): void => {
    for (const target of items) target.dataset.revealed = "true";
  };

  if (reducedMotion) {
    revealAll(targets);
    return () => {
      delete root.dataset.scrollMotion;
    };
  }

  if (pending.length === 0 && watchAdded === undefined) {
    revealAll(targets);
    return () => {
      delete root.dataset.scrollMotion;
    };
  }

  let observer: RevealObserver<T> | null = null;
  const onIntersect = (target: T): void => {
    target.dataset.revealed = "true";
    observer?.unobserve(target);
  };
  observer = createObserver?.(onIntersect) ?? null;

  if (observer === null) {
    revealAll(targets);
    return () => {
      delete root.dataset.scrollMotion;
    };
  }

  for (const target of pending) observer.observe(target);

  const stopWatching =
    watchAdded?.((added) => {
      for (const target of added) {
        if (target.dataset.revealed !== "true") observer?.observe(target);
      }
    }) ?? null;

  return () => {
    stopWatching?.();
    observer?.disconnect();
    delete root.dataset.scrollMotion;
  };
}
