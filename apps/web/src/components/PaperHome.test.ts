import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ pathname: "/projects" }));

vi.mock("next/link", () => ({
  default: (props: { href: string; children?: ReactNode; [key: string]: unknown }) => {
    const { href, children, ...rest } = props;
    return createElement("a", { href, ...rest }, children);
  },
}));
vi.mock("next/navigation", () => ({ usePathname: () => mocks.pathname }));
vi.mock("@/app/login/actions", () => ({
  signInWithGitHub: vi.fn(),
  signOutOfOsQuest: vi.fn(),
}));

import type { Viewer } from "@/lib/viewer";
import { ExpChip } from "./ExpChip";
import { ExploreProjectsButton } from "./ExploreProjectsButton";
import { HomeRepoStarButton } from "./HomeRepoStarButton";
import { NetFieldStage } from "./NetFieldStage";
import { NotificationInbox, NotificationInboxPanelView } from "./NotificationInbox";
import { PaperBackground } from "./PaperBackground";
import { PaperFooter } from "./PaperFooter";
import { SiteHeader } from "./SiteHeader";

const VIEWER: Viewer = {
  id: "11111111-1111-4111-8111-111111111111",
  login: "octocat",
  avatarUrl: "https://avatars.githubusercontent.com/u/700001",
  expTotal: "1600",
  expTotalFormatted: "1,600",
  tierKey: "tier-radiant",
  tierName: "Radiant",
  isAdmin: false,
};

function clean(html: string): string {
  return html.replace(/<!-- -->/g, "");
}

describe("SiteHeader", () => {
  it("renders the real primary routes and GitHub login CTA for signed-out visitors", () => {
    const html = clean(renderToStaticMarkup(createElement(SiteHeader)));
    expect(html).toContain("Primary navigation");
    expect(html).toContain('href="/"');
    expect(html).toContain('href="/projects"');
    expect(html).toContain('href="/my-repo"');
    expect(html).toContain('href="/about"');
    expect(html).toContain('href="/dashboard"');
    expect(html).toContain("Dashboard");
    expect(html).not.toContain('href="/claims"');
    expect(html).not.toContain("My claims");
    expect(html).not.toContain("/login?callbackUrl=/dashboard");
    expect(html).not.toContain('href="/login"');
    expect(html).toContain("GitHub login");
    expect(html).toContain('aria-label="GitHub login"');
    expect(html).toContain('name="callbackUrl"');
    expect(html).toContain('value="/dashboard"');
    expect(html).toContain('class="site-nav-login-form"');
    expect(html).toContain('class="site-nav-brand"');
    expect(html).toContain('class="site-nav-brand-mark"');
    expect(html).toContain('class="site-nav-slider is-hidden"');
    expect(html).toContain('class="site-nav-link is-active" aria-current="page"');
    expect(html).not.toContain('href="/admin"');
    expect(html).not.toContain('href="/repos"');
    expect(html).not.toContain('href="/issues"');
    expect(html).not.toContain('href="/leaderboard"');
    expect(html).not.toContain('href="/points"');
    expect(html).not.toContain('style="');
  });

  it("does not highlight any nav item on the home page", () => {
    mocks.pathname = "/";
    const html = clean(renderToStaticMarkup(createElement(SiteHeader)));
    mocks.pathname = "/projects";
    expect(html).toContain('class="site-nav-slider is-hidden"');
    expect(html).not.toContain("site-nav-link is-active");
    expect(html).not.toContain('aria-current="page"');
  });

  it("shows the GitHub star link only on the home route, outside the header", () => {
    mocks.pathname = "/";
    const star = clean(renderToStaticMarkup(createElement(HomeRepoStarButton)));
    expect(star).toContain('class="home-repo-star"');
    expect(star).toContain('href="https://github.com/anurag14-07/MUGEN"');
    expect(star).toContain('target="_blank"');
    expect(star).toContain('rel="noopener noreferrer"');
    expect(star).toContain('aria-label="Give a star to MUGEN on GitHub (opens in a new tab)"');
    expect(star).toContain('class="home-repo-star-icon"');
    expect(star).toContain('class="home-repo-star-label"');
    expect(star).toContain(">Give a star</span>");
    expect(star).not.toContain('style="');

    const header = clean(renderToStaticMarkup(createElement(SiteHeader)));
    expect(header).not.toContain("home-repo-star");
    expect(header).not.toContain("https://github.com/anurag14-07/MUGEN");

    mocks.pathname = "/projects";
    expect(renderToStaticMarkup(createElement(HomeRepoStarButton))).toBe("");
  });

  it("shows the avatar inbox trigger for a signed-in viewer", () => {
    const html = clean(renderToStaticMarkup(createElement(SiteHeader, { viewer: VIEWER })));
    expect(html).toContain('aria-label="Open notifications for octocat"');
    expect(html).toContain('aria-haspopup="true"');
    expect(html).toContain('aria-controls="notification-inbox-panel"');
    expect(html).toContain("inbox-avatar-img");
    expect(html).toContain('href="/dashboard"');
    expect(html).not.toContain('href="/u/octocat"');
    expect(html).not.toContain("View profile");
    expect(html).not.toContain('href="/claims"');
    expect(html).not.toContain("/login?callbackUrl=/dashboard");
    expect(html).not.toContain('href="/login"');
    expect(html).not.toContain("GitHub login");
  });

  it("adds the Admin link only for verified admins", () => {
    const admin = clean(
      renderToStaticMarkup(createElement(SiteHeader, { viewer: { ...VIEWER, isAdmin: true } })),
    );
    expect(admin).toContain('href="/admin"');
    expect(admin).toContain("Admin");

    const member = clean(renderToStaticMarkup(createElement(SiteHeader, { viewer: VIEWER })));
    expect(member).not.toContain('href="/admin"');
  });

  it("keeps navigation visible and placeholders the account while the viewer streams", () => {
    const html = clean(renderToStaticMarkup(createElement(SiteHeader, { pending: true })));
    expect(html).toContain('href="/projects"');
    expect(html).toContain('href="/dashboard"');
    expect(html).not.toContain('href="/claims"');
    expect(html).toContain("site-nav-account-skeleton");
    expect(html).not.toContain('aria-label="GitHub login"');
    expect(html).not.toContain('aria-label="Open notifications');
  });

  it("renders the accessible day/night toggle and reflects a dark cookie", () => {
    const light = clean(renderToStaticMarkup(createElement(SiteHeader)));
    expect(light).toContain('type="button"');
    expect(light).toContain('class="theme-toggle"');
    expect(light).toContain('aria-label="Switch to night mode"');
    expect(light).toContain('aria-pressed="false"');
    expect(light).not.toContain('style="');

    const dark = clean(renderToStaticMarkup(createElement(SiteHeader, { theme: "dark" })));
    expect(dark).toContain('class="theme-toggle is-dark"');
    expect(dark).toContain('aria-label="Switch to day mode"');
    expect(dark).toContain('aria-pressed="true"');
  });
});

describe("PaperFooter", () => {
  it("keeps brand, contacts, account shortcuts and copyright", () => {
    const html = clean(renderToStaticMarkup(createElement(PaperFooter)));
    for (const href of ["/settings/profile", "/settings/account", "/my-repo#track-your-projects"]) {
      expect(html).toContain(`href="${href}"`);
    }
    expect(html).toContain('aria-label="Contacts"');
    expect(html).toContain("Contacts");
    const contacts = [
      {
        href: "https://github.com/anurag14-07/MUGEN",
        label: "GitHub",
      },
      {
        href: "https://www.linkedin.com/in/vishal-vishwakarma-693502382/",
        label: "LinkedIn",
      },
      {
        href: "https://x.com/Pe4rl_85",
        label: "X",
      },
      {
        href: "https://dev.to/vishal_vishwakarma_30e53a/mugen-infinity-2pgo",
        label: "Dev",
      },
    ];
    for (const contact of contacts) {
      expect(html).toContain(`href="${contact.href}"`);
      expect(html).toContain(`<span>${contact.label}</span>`);
      expect(html).toContain(`aria-label="${contact.label} (opens in a new tab)"`);
    }
    expect((html.match(/class="paper-footer-contact-icon"/g) ?? []).length).toBe(4);
    expect((html.match(/target="_blank"/g) ?? []).length).toBe(4);
    expect((html.match(/rel="noopener noreferrer"/g) ?? []).length).toBe(4);
    expect(html).toContain("Track your projects");
    expect(html).toContain("© 2026 MUGEN Open Source. Hand-curated, never scraped.");
    expect(html).toContain('class="paper-footer-legal"');
    expect(html).toContain('href="/privacy"');
    expect(html).toContain('href="/terms"');
    expect(html).toContain(">Privacy</a>");
    expect(html).toContain(">Terms</a>");
    expect(html).not.toContain("Workspace");
    expect(html).not.toContain("Resources");
    expect(html).not.toContain("Postgres-backed catalog");
    expect(html).not.toContain("GitHub sync via worker");
    for (const removed of [
      "/projects",
      "/issues",
      "/leaderboard",
      "/points",
      "/dashboard",
      "/how-points-work",
      "/my-repo",
      "/about",
    ]) {
      expect(html).not.toContain(`href="${removed}"`);
    }
    expect(html).not.toContain("EXP history");
    expect(html).not.toContain("How EXP works");
    expect(html).not.toContain("About MUGEN");
    expect(html).not.toContain("/my/submissions");
    expect(html).not.toContain("My submissions");
    expect(html).not.toContain('href="/claims"');
    expect(html).not.toContain('href="/repos"');
    expect(html).not.toContain('href="/submit"');
    expect(html).not.toContain('href="/admin"');
    expect(html).not.toContain('href="/login"');
    expect(html).toContain("Sign in with GitHub");
    expect(html).toContain('class="paper-footer-login-form"');
    expect(html).toContain('name="callbackUrl"');
    expect(html).toContain('value="/dashboard"');
    expect(html).not.toContain('style="');
  });

  it("adds the Admin panel link only for verified admins", () => {
    const html = renderToStaticMarkup(createElement(PaperFooter, { showAdminPanel: true }));
    expect(html).toContain('href="/admin"');
    expect(html).toContain("Admin panel");
  });

  it("can stream the admin shortcut through the adminLink slot", () => {
    const html = renderToStaticMarkup(
      createElement(PaperFooter, { adminLink: createElement("span", null, "streamed admin") }),
    );
    expect(html).toContain("streamed admin");
    expect(html).not.toContain('href="/admin"');
  });

  it("does not render the removed giant MUGEN footer sign-off", () => {
    const html = clean(renderToStaticMarkup(createElement(PaperFooter)));
    expect(html).toContain("paper-footer-bottom");
    expect(html).not.toContain("paper-footer-signature");
    expect(html).not.toContain('data-reveal="footer-signature"');
    expect(html).not.toContain('style="');
  });
});

describe("NetFieldStage", () => {
  it("renders a clean canvas stage with only hero children and no repo cards", () => {
    const html = clean(
      renderToStaticMarkup(
        createElement(NetFieldStage, null, createElement("p", null, "Hero copy")),
      ),
    );
    expect(html).toContain('class="home-net"');
    expect(html).toContain('class="home-net-canvas"');
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain("Hero copy");
    expect(html).not.toContain("home-net-cards");
    expect(html).not.toContain("home-net-card");
    expect(html).not.toContain("Featured repositories");
    expect(html).not.toContain('href="/repos/');
    expect(html).not.toContain('style="');
  });
});

describe("PaperBackground", () => {
  it("renders the day sky, seven clouds and night veil on every route", () => {
    for (const path of ["/", "/projects", "/leaderboard", "/my-repo"]) {
      mocks.pathname = path;
      const html = clean(renderToStaticMarkup(createElement(PaperBackground)));
      expect(html, path).toContain('id="paper-bg-canvas"');
      expect(html, path).toContain('class="paper-bg-canvas"');
      expect(html, path).toContain('aria-hidden="true"');
      expect(html, path).toContain('class="home-sky"');
      expect(html, path).toContain('class="home-sky-gradient"');
      expect(html, path).toContain('class="home-sky-clouds"');
      expect(html.match(/class="home-sky-cloud home-sky-cloud-\d"/g), path).toHaveLength(7);
      expect(html.match(/class="home-sky-cloud-shape"/g), path).toHaveLength(7);
      expect(html, path).toContain('class="home-sky-veil"');
      expect(html, path).not.toContain('style="');
      expect(html, path).not.toContain("<script");
    }
    mocks.pathname = "/projects";
  });
});

describe("ExploreProjectsButton", () => {
  it("renders the exact Metallic Blue explore link to /projects without inline styles or scripts", () => {
    const html = clean(renderToStaticMarkup(createElement(ExploreProjectsButton)));
    expect(html).toContain('class="explore-metallic-btn"');
    expect(html).toContain('href="/projects"');
    expect(html).toContain('class="btn-label"');
    expect(html).toContain("Explore Projects");
    expect(html).toContain('class="btn-arrow"');
    expect(html).toContain('viewBox="0 0 24 24"');
    expect(html).toContain('d="M5 12h14"');
    expect(html).toContain('d="m13 5 7 7-7 7"');
    expect(html).toMatch(/<svg[^>]*aria-hidden="true"/);
    expect(html).not.toContain("<button");
    expect(html).not.toContain('style="');
    expect(html).not.toContain("<script");
  });
});

describe("ExpChip", () => {
  it("renders the EXP total, tier and a native progress bar", () => {
    const html = clean(renderToStaticMarkup(createElement(ExpChip, { viewer: VIEWER })));
    expect(html).toContain("1,600");
    expect(html).toContain("EXP");
    expect(html).toContain("Radiant");
    expect(html).toContain('class="exp-chip-emblem"');
    expect(html).toContain("<progress");
    expect(html).toContain('class="exp-chip-progress"');
    expect(html).toContain('max="100"');
    expect(html).toContain('value="60"');
    expect(html).toContain('aria-label="1,600 EXP — Radiant tier"');
    expect(html).not.toContain('style="');
  });
});

describe("NotificationInbox", () => {
  const NOTIFICATIONS = [
    {
      id: "22222222-2222-4222-8222-222222222222",
      kind: "points_awarded" as const,
      title: "EXP awarded",
      body: "+120 EXP for a merged PR.",
      href: "/points",
      createdAt: "2026-12-19T12:00:00.000Z",
    },
    {
      id: "33333333-3333-4333-8333-333333333333",
      kind: "decoration_unlocked" as const,
      title: "Decoration unlocked",
      body: "First Merge",
      href: null,
      createdAt: "2026-12-19T11:00:00.000Z",
    },
  ];

  it("renders the hidden panel with an empty state when opened", () => {
    const html = clean(
      renderToStaticMarkup(
        createElement(NotificationInboxPanelView, {
          open: false,
          notifications: [],
          pending: false,
          onClose: vi.fn(),
          onRead: vi.fn(),
          onReadAll: vi.fn(),
        }),
      ),
    );
    expect(html).toContain('id="notification-inbox-panel"');
    expect(html).toContain('aria-label="Notifications"');
    expect(html).toContain(' hidden=""');
    expect(html).toContain("You’re all caught up");
    expect(html).not.toContain('href="/u/octocat"');
    expect(html).not.toContain("View profile");
    expect(html).toContain("Sign out");
    expect(html).not.toContain("Mark all as read");
  });

  it("lists notifications with read controls and safe internal links", () => {
    const html = clean(
      renderToStaticMarkup(
        createElement(NotificationInboxPanelView, {
          open: true,
          notifications: NOTIFICATIONS,
          pending: false,
          onClose: vi.fn(),
          onRead: vi.fn(),
          onReadAll: vi.fn(),
        }),
      ),
    );
    expect(html).not.toContain(' hidden=""');
    expect(html).toContain('data-kind="points_awarded"');
    expect(html).toContain("EXP awarded");
    expect(html).toContain("+120 EXP for a merged PR.");
    expect(html).toContain('href="/points"');
    expect(html).toContain('aria-label="Mark &quot;EXP awarded&quot; as read"');
    expect(html).toContain("Mark all as read");
    expect(html).not.toContain("/u/octo%20cat");
    expect(html).not.toContain("View profile");
    expect(html).toContain("Sign out");
    expect(html).not.toContain("style=");
  });

  it("renders the trigger button with an accessible label", () => {
    const html = clean(
      renderToStaticMarkup(
        createElement(NotificationInbox, {
          viewer: { login: "octocat", avatarUrl: null },
        }),
      ),
    );
    expect(html).toContain("inbox-trigger");
    expect(html).toContain('aria-label="Open notifications for octocat"');
    expect(html).toContain("inbox-avatar-fallback");
    expect(html).toContain('aria-expanded="false"');
    expect(html).not.toContain("inbox-unread-dot");
  });
});
