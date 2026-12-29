import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn() }),
}));

import { FilterForm } from "./FilterForm";

describe("FilterForm", () => {
  it("marks the filter shell as a scroll-reveal rise target without an Apply filters button", () => {
    const html = renderToStaticMarkup(
      createElement(
        FilterForm,
        { action: "/projects" } as Parameters<typeof FilterForm>[0],
        createElement("input", { name: "q", type: "search" }),
      ),
    );

    expect(html).toContain('data-reveal="rise"');
    expect(html).toContain('class="filter-form"');
    expect(html).not.toContain('type="submit"');
    expect(html).not.toContain("Apply filters");
    expect(html).not.toContain("style=");
  });

  it("omits the Apply filters button for issue filters as well", () => {
    const html = renderToStaticMarkup(
      createElement(
        FilterForm,
        { action: "/issues" } as Parameters<typeof FilterForm>[0],
        createElement("select", { name: "rating" }, createElement("option", { value: "" }, "Any")),
      ),
    );

    expect(html).toContain('action="/issues"');
    expect(html).not.toContain("Apply filters");
    expect(html).not.toContain('type="submit"');
  });
});
