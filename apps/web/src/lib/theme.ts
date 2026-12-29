/**
 * Public site theme helpers.
 *
 * The chosen theme lives in a long-lived cookie so the root layout can set
 * `data-theme` on <html> during SSR (no flash). With no cookie, CSS
 * `light-dark()` follows the operating system preference and the client
 * helpers resolve the active theme the same way for canvas palettes.
 */

export const THEME_COOKIE_NAME = "mugen-theme";
export const THEME_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export type Theme = "light" | "dark";

/** Accept only the two persisted theme values; anything else is ignored. */
export function parseTheme(value: string | null | undefined): Theme | null {
  return value === "light" || value === "dark" ? value : null;
}

/** Explicit choice wins; otherwise follow the system preference. */
export function resolveTheme(stored: Theme | null, prefersDark: boolean): Theme {
  if (stored !== null) return stored;
  return prefersDark ? "dark" : "light";
}

/** Serialize the persisted theme cookie with conservative attributes. */
export function serializeThemeCookie(theme: Theme, options: { secure?: boolean } = {}): string {
  const parts = [
    `${THEME_COOKIE_NAME}=${theme}`,
    "Path=/",
    `Max-Age=${THEME_COOKIE_MAX_AGE}`,
    "SameSite=Lax",
  ];
  if (options.secure === true) parts.push("Secure");
  return parts.join("; ");
}

function prefersDarkScheme(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

/** Resolve the theme currently applied to the document. */
export function readDocumentTheme(): Theme {
  if (typeof document === "undefined") return "light";
  const attr = parseTheme(document.documentElement.dataset.theme);
  if (attr !== null) return attr;
  return resolveTheme(null, prefersDarkScheme());
}

/** Apply an explicit theme to the document root. */
export function applyDocumentTheme(theme: Theme): void {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.theme = theme;
}

/** Persist the explicit theme choice in the cookie read by the server. */
export function persistTheme(theme: Theme): void {
  if (typeof document === "undefined") return;
  const secure = typeof location !== "undefined" && location.protocol === "https:";
  document.cookie = serializeThemeCookie(theme, { secure });
}

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Subscribe to active-theme changes caused by the toggle (data-theme
 * attribute) or an OS color-scheme switch while the visitor follows the
 * system preference. Returns an unsubscribe function.
 */
export function subscribeTheme(listener: (theme: Theme) => void): () => void {
  if (typeof document === "undefined") return () => undefined;
  let last = readDocumentTheme();
  const notify = (): void => {
    const next = readDocumentTheme();
    if (next === last) return;
    last = next;
    listener(next);
  };

  const observer = typeof MutationObserver === "function" ? new MutationObserver(notify) : null;
  observer?.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });

  const media =
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-color-scheme: dark)")
      : null;
  media?.addEventListener("change", notify);

  return () => {
    observer?.disconnect();
    media?.removeEventListener("change", notify);
  };
}
