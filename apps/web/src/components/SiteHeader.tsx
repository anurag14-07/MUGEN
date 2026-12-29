import Link from "next/link";
import type { Theme } from "@/lib/theme";
import type { Viewer } from "@/lib/viewer";
import { GitHubLoginButton } from "./GitHubLoginButton";
import { NotificationInbox } from "./NotificationInbox";
import { SiteNavLinks } from "./SiteNavLinks";
import { ThemeToggle } from "./ThemeToggle";

export interface SiteHeaderProps {
  /** Freshly resolved viewer from the root layout; never a security boundary. */
  readonly viewer?: Viewer | null;
  /** Streamed viewer lookup: keep the static navigation visible, placeholder the account. */
  readonly pending?: boolean;
  /** Theme stored in the cookie on the server; undefined follows the OS. */
  readonly theme?: Theme | undefined;
}

function BrandMark() {
  return (
    <svg
      className="site-nav-brand-mark"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <rect className="site-nav-brand-mark-base" x="2.5" y="2.5" width="19" height="19" rx="5.5" />
      <rect className="site-nav-brand-mark-core" x="6.5" y="6.5" width="11" height="11" rx="2.8" />
    </svg>
  );
}

/**
 * Sticky metallic pill navigation for the public site. Every destination is a
 * real route; Admin appears only when the layout resolved a fresh verified admin.
 * Signed-out visitors get the GitHub login CTA, signed-in viewers get the
 * avatar that opens their in-app notification inbox. Dashboard is always the
 * `/dashboard` claims tracker and handles the signed-in/signed-out state itself.
 */
export function SiteHeader({ viewer = null, pending = false, theme }: SiteHeaderProps) {
  return (
    <header className="site-header">
      <nav className="site-header-nav" aria-label="Primary navigation">
        <Link className="site-nav-brand" href="/">
          <span>MUGEN</span>
          <BrandMark />
        </Link>
        <SiteNavLinks isAdmin={viewer?.isAdmin === true} />
        <span className="site-nav-account">
          <ThemeToggle initialTheme={theme} />
          {pending ? (
            <span className="site-nav-account-skeleton" aria-hidden="true" />
          ) : viewer === null ? (
            <GitHubLoginButton />
          ) : (
            <NotificationInbox viewer={{ login: viewer.login, avatarUrl: viewer.avatarUrl }} />
          )}
        </span>
      </nav>
    </header>
  );
}
