import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));

import { RevealWords } from "./RevealWords";
import { ScrollRevealObserver } from "./ScrollRevealObserver";

describe("RevealWords", () => {
  it("splits text into directional word spans with staggered delay classes", () => {
    const html = renderToStaticMarkup(
      createElement(RevealWords, { text: "What is MUGEN?", start: 0 }),
    );

    expect(html).toContain('class="reveal-word reveal-delay-0" data-from="down">What</span>');
    expect(html).toContain('class="reveal-word reveal-delay-1" data-from="left">is</span>');
    expect(html).toContain('class="reveal-word reveal-delay-2" data-from="up">MUGEN?</span>');
    expect(html).not.toContain('style="');
    expect(html).not.toContain("<script");
  });

  it("honours the start offset for adjacent phrases", () => {
    const html = renderToStaticMarkup(
      createElement(RevealWords, { text: "first issue", start: 3 }),
    );

    expect(html).toContain('class="reveal-word reveal-delay-3" data-from="right">first</span>');
    expect(html).toContain('class="reveal-word reveal-delay-4" data-from="down">issue</span>');
  });
});

describe("ScrollRevealObserver", () => {
  it("renders no markup so SSR output stays free of scripts and inline styles", () => {
    expect(renderToStaticMarkup(createElement(ScrollRevealObserver))).toBe("");
  });
});
