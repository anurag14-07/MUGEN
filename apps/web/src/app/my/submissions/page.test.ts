import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  permanentRedirect: vi.fn(),
}));

vi.mock("next/navigation", () => ({ permanentRedirect: mocks.permanentRedirect }));

import MySubmissionsRedirectPage from "./page";

beforeEach(() => {
  mocks.permanentRedirect.mockReset();
});

describe("/my/submissions redirect", () => {
  it("permanently redirects to Track your projects on My repo", async () => {
    await MySubmissionsRedirectPage({ searchParams: Promise.resolve({}) });
    expect(mocks.permanentRedirect).toHaveBeenCalledWith("/my-repo#track-your-projects");
  });

  it("preserves a valid cursor and jumps to the tracked projects section", async () => {
    await MySubmissionsRedirectPage({
      searchParams: Promise.resolve({ cursor: "cursor-2", unknown: "x" }),
    });
    expect(mocks.permanentRedirect).toHaveBeenCalledWith(
      "/my-repo?cursor=cursor-2#track-your-projects",
    );
  });

  it("drops invalid cursors and uses the first value of repeated params", async () => {
    await MySubmissionsRedirectPage({
      searchParams: Promise.resolve({ cursor: ["next", "ignored"] }),
    });
    expect(mocks.permanentRedirect).toHaveBeenCalledWith(
      "/my-repo?cursor=next#track-your-projects",
    );

    mocks.permanentRedirect.mockClear();
    await MySubmissionsRedirectPage({
      searchParams: Promise.resolve({ cursor: "   " }),
    });
    expect(mocks.permanentRedirect).toHaveBeenCalledWith("/my-repo#track-your-projects");
  });
});
