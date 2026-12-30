import { describe, expect, it, vi } from "vitest";
import {
  initScrollReveal,
  REVEAL_DELAY_STEPS,
  REVEAL_OBSERVER_THRESHOLD,
  type RevealObserver,
  type RevealRoot,
  type RevealTarget,
  revealWordPlan,
} from "./scroll-reveal";

function target(): RevealTarget & { dataset: { revealed?: string } } {
  return { dataset: {} };
}

function root(): RevealRoot & { dataset: { scrollMotion?: string } } {
  return { dataset: {} };
}

describe("revealWordPlan", () => {
  it("splits text into words with cycling directions and stagger slots", () => {
    const plan = revealWordPlan("Find   the repo.", 0);
    expect(plan).toEqual([
      { word: "Find", from: "down", delay: 0 },
      { word: "the", from: "left", delay: 1 },
      { word: "repo.", from: "up", delay: 2 },
    ]);
  });

  it("continues the direction and delay rhythm from a start offset", () => {
    const plan = revealWordPlan("one two three", 3);
    expect(plan.map((item) => item.from)).toEqual(["right", "down", "left"]);
    expect(plan.map((item) => item.delay)).toEqual([3, 4, 5]);
  });

  it("wraps the stagger slot and tolerates empty or invalid starts", () => {
    const long = revealWordPlan(
      Array.from({ length: REVEAL_DELAY_STEPS + 1 }, (_, index) => `w${index}`).join(" "),
      0,
    );
    expect(long[0]?.delay).toBe(0);
    expect(long[REVEAL_DELAY_STEPS]?.delay).toBe(0);
    expect(revealWordPlan("   ", 4)).toEqual([]);
    expect(revealWordPlan("a b", Number.NaN)[0]?.from).toBe("down");
    expect(revealWordPlan("a b", -5)[0]?.delay).toBe(0);
  });
});

describe("reveal observer configuration", () => {
  it("uses a zero threshold so targets taller than the viewport can be revealed", () => {
    expect(REVEAL_OBSERVER_THRESHOLD).toBe(0);
  });
});

describe("initScrollReveal", () => {
  it("marks the root ready, observes pending targets and reveals on intersection", () => {
    const documentRoot = root();
    const first = target();
    const second = target();
    let callback: (target: RevealTarget) => void = () => undefined;
    const observer: RevealObserver = {
      observe: vi.fn(),
      unobserve: vi.fn(),
      disconnect: vi.fn(),
    };
    const createObserver = vi.fn((onIntersect: (target: RevealTarget) => void) => {
      callback = onIntersect;
      return observer;
    });

    const cleanup = initScrollReveal({
      root: documentRoot,
      targets: [first, second],
      reducedMotion: false,
      createObserver,
    });

    expect(documentRoot.dataset.scrollMotion).toBe("ready");
    expect(observer.observe).toHaveBeenCalledTimes(2);
    expect(observer.observe).toHaveBeenCalledWith(first);
    expect(observer.observe).toHaveBeenCalledWith(second);
    expect(first.dataset.revealed).toBeUndefined();

    callback(first);
    expect(first.dataset.revealed).toBe("true");
    expect(observer.unobserve).toHaveBeenCalledWith(first);
    expect(second.dataset.revealed).toBeUndefined();

    cleanup();
    expect(observer.disconnect).toHaveBeenCalledTimes(1);
    expect(documentRoot.dataset.scrollMotion).toBeUndefined();
  });

  it("skips already revealed targets so shared chrome does not replay", () => {
    const documentRoot = root();
    const revealed = target();
    revealed.dataset.revealed = "true";
    const pending = target();
    const observer: RevealObserver = {
      observe: vi.fn(),
      unobserve: vi.fn(),
      disconnect: vi.fn(),
    };
    const createObserver = vi.fn(() => observer);

    const cleanup = initScrollReveal({
      root: documentRoot,
      targets: [revealed, pending],
      reducedMotion: false,
      createObserver,
    });

    expect(observer.observe).toHaveBeenCalledTimes(1);
    expect(observer.observe).toHaveBeenCalledWith(pending);
    cleanup();
  });

  it("reveals everything immediately under reduced motion without an observer", () => {
    const documentRoot = root();
    const first = target();
    const second = target();
    const createObserver = vi.fn();

    const cleanup = initScrollReveal({
      root: documentRoot,
      targets: [first, second],
      reducedMotion: true,
      createObserver,
    });

    expect(createObserver).not.toHaveBeenCalled();
    expect(first.dataset.revealed).toBe("true");
    expect(second.dataset.revealed).toBe("true");
    expect(documentRoot.dataset.scrollMotion).toBe("ready");
    cleanup();
    expect(documentRoot.dataset.scrollMotion).toBeUndefined();
  });

  it("falls back to revealing everything when IntersectionObserver is unavailable", () => {
    const documentRoot = root();
    const first = target();
    const cleanup = initScrollReveal({
      root: documentRoot,
      targets: [first],
      reducedMotion: false,
      createObserver: () => null,
    });

    expect(first.dataset.revealed).toBe("true");
    cleanup();
    expect(documentRoot.dataset.scrollMotion).toBeUndefined();
  });

  it("reveals all targets when there is nothing new to observe", () => {
    const documentRoot = root();
    const first = target();
    first.dataset.revealed = "true";
    const createObserver = vi.fn();

    const cleanup = initScrollReveal({
      root: documentRoot,
      targets: [first],
      reducedMotion: false,
      createObserver,
    });

    expect(createObserver).not.toHaveBeenCalled();
    expect(first.dataset.revealed).toBe("true");
    cleanup();
  });

  it("observes dynamic targets passed through watchAdded", () => {
    const documentRoot = root();
    const first = target();
    const dynamic = target();
    const alreadyRevealed = target();
    alreadyRevealed.dataset.revealed = "true";
    let callback: (target: RevealTarget) => void = () => undefined;
    let onAdded: (targets: readonly RevealTarget[]) => void = () => undefined;
    const observer: RevealObserver = {
      observe: vi.fn(),
      unobserve: vi.fn(),
      disconnect: vi.fn(),
    };
    const stopWatching = vi.fn();
    const watchAdded = vi.fn((handler: (targets: readonly RevealTarget[]) => void) => {
      onAdded = handler;
      return stopWatching;
    });

    const cleanup = initScrollReveal({
      root: documentRoot,
      targets: [first],
      reducedMotion: false,
      createObserver: (handler) => {
        callback = handler;
        return observer;
      },
      watchAdded,
    });

    expect(watchAdded).toHaveBeenCalledTimes(1);
    expect(observer.observe).toHaveBeenCalledTimes(1);

    onAdded([dynamic, alreadyRevealed]);
    expect(observer.observe).toHaveBeenCalledTimes(2);
    expect(observer.observe).toHaveBeenLastCalledWith(dynamic);

    callback(dynamic);
    expect(dynamic.dataset.revealed).toBe("true");
    expect(observer.unobserve).toHaveBeenCalledWith(dynamic);

    cleanup();
    expect(stopWatching).toHaveBeenCalledTimes(1);
    expect(observer.disconnect).toHaveBeenCalledTimes(1);
    expect(documentRoot.dataset.scrollMotion).toBeUndefined();
  });

  it("still installs an observer and watcher when the first render has no pending targets", () => {
    const documentRoot = root();
    const first = target();
    first.dataset.revealed = "true";
    const dynamic = target();
    let onAdded: (targets: readonly RevealTarget[]) => void = () => undefined;
    const observer: RevealObserver = {
      observe: vi.fn(),
      unobserve: vi.fn(),
      disconnect: vi.fn(),
    };
    const createObserver = vi.fn(() => observer);
    const watchAdded = vi.fn((handler: (targets: readonly RevealTarget[]) => void) => {
      onAdded = handler;
      return () => undefined;
    });

    const cleanup = initScrollReveal({
      root: documentRoot,
      targets: [first],
      reducedMotion: false,
      createObserver,
      watchAdded,
    });

    expect(createObserver).toHaveBeenCalledTimes(1);
    expect(observer.observe).not.toHaveBeenCalled();
    expect(first.dataset.revealed).toBe("true");

    onAdded([dynamic]);
    expect(dynamic.dataset.revealed).toBeUndefined();
    expect(observer.observe).toHaveBeenCalledWith(dynamic);
    cleanup();
  });

  it("skips the watcher when an added node is already revealed", () => {
    const documentRoot = root();
    const dynamic = target();
    let onAdded: (targets: readonly RevealTarget[]) => void = () => undefined;
    const observer: RevealObserver = {
      observe: vi.fn(),
      unobserve: vi.fn(),
      disconnect: vi.fn(),
    };

    const cleanup = initScrollReveal({
      root: documentRoot,
      targets: [],
      reducedMotion: false,
      createObserver: () => observer,
      watchAdded: (handler) => {
        onAdded = handler;
        return null;
      },
    });

    onAdded([dynamic]);
    expect(observer.observe).toHaveBeenCalledWith(dynamic);
    cleanup();
  });

  it("does not install a watcher under reduced motion or without an observer", () => {
    const reducedWatch = vi.fn();
    const reducedCleanup = initScrollReveal({
      root: root(),
      targets: [target()],
      reducedMotion: true,
      createObserver: vi.fn(),
      watchAdded: reducedWatch,
    });
    expect(reducedWatch).not.toHaveBeenCalled();
    reducedCleanup();

    const noObserverWatch = vi.fn();
    const noObserverTarget = target();
    const noObserverCleanup = initScrollReveal({
      root: root(),
      targets: [noObserverTarget],
      reducedMotion: false,
      createObserver: () => null,
      watchAdded: noObserverWatch,
    });
    expect(noObserverWatch).not.toHaveBeenCalled();
    expect(noObserverTarget.dataset.revealed).toBe("true");
    noObserverCleanup();
  });
});
