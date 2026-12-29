import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MaintainerAvatars } from "./MaintainerAvatars";

describe("MaintainerAvatars", () => {
  it("renders compact avatar-only links to GitHub profiles", () => {
    const html = renderToStaticMarkup(
      createElement(MaintainerAvatars, {
        maintainers: [
          { login: "octocat", source: "contributor" },
          { login: "hubot", source: "codeowners" },
        ],
      }),
    );

    expect(html).toContain('class="maintainer-list"');
    expect(html).toContain('href="https://github.com/octocat"');
    expect(html).toContain('href="https://github.com/hubot"');
    expect(html).toContain('src="https://avatars.githubusercontent.com/octocat?size=80"');
    expect(html).toContain('aria-label="@octocat on GitHub"');
    expect(html).toContain('title="@octocat · Top contributor"');
    expect(html).toContain('alt=""');
    expect(html).not.toContain(">@octocat<");
    expect(html).not.toContain(">Top contributor<");
    expect(html.match(/<img /g)).toHaveLength(2);
  });

  it("renders the empty state when no maintainers are recorded", () => {
    const html = renderToStaticMarkup(createElement(MaintainerAvatars, { maintainers: [] }));
    expect(html).toBe("<p>No maintainers recorded yet.</p>");
  });
});
