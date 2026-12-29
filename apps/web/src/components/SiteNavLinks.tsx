"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

interface SiteNavItem {
  readonly href: string;
  readonly label: string;
}

const NAV_ITEMS: readonly SiteNavItem[] = [
  { href: "/projects", label: "Projects" },
  { href: "/my-repo", label: "My repo" },
  { href: "/dashboard", label: "Dashboard" },
  { href: "/about", label: "About" },
];

const ADMIN_ITEM: SiteNavItem = { href: "/admin", label: "Admin" };

/**
 * Metallic header navigation track. The frosted cool-slate slider follows the
 * hovered or focused link and settles back on the current route; the homepage
 * keeps Projects highlighted like the supplied header reference. Position is
 * written through CSSOM so SSR output stays free of inline styles under CSP.
 */
export function SiteNavLinks({ isAdmin = false }: { readonly isAdmin?: boolean }) {
  const pathname = usePathname();
  const items = isAdmin ? [...NAV_ITEMS, ADMIN_ITEM] : NAV_ITEMS;
  const currentHref =
    items.find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`))?.href ??
    null;
  const activeHref = currentHref ?? (pathname === "/" ? "/projects" : null);
  const [previewHref, setPreviewHref] = useState<string | null>(null);
  const targetHref = previewHref ?? activeHref;
  const trackRef = useRef<HTMLSpanElement | null>(null);
  const sliderRef = useRef<HTMLSpanElement | null>(null);
  const linkRefs = useRef(new Map<string, HTMLAnchorElement>());

  useEffect(() => {
    const track = trackRef.current;
    const slider = sliderRef.current;
    if (track === null || slider === null) return;

    const positionSlider = (): void => {
      const link = targetHref === null ? undefined : linkRefs.current.get(targetHref);
      if (link === undefined) {
        slider.classList.add("is-hidden");
        slider.style.width = "0px";
        return;
      }

      const trackRect = track.getBoundingClientRect();
      const linkRect = link.getBoundingClientRect();
      slider.style.width = `${linkRect.width}px`;
      slider.style.setProperty("--slider-x", `${linkRect.left - trackRect.left}px`);
      slider.classList.remove("is-hidden");
    };

    positionSlider();

    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", positionSlider);
      return () => window.removeEventListener("resize", positionSlider);
    }

    const observer = new ResizeObserver(positionSlider);
    observer.observe(track);
    for (const link of linkRefs.current.values()) observer.observe(link);
    return () => observer.disconnect();
  }, [targetHref]);

  const clearPreviewWhenLeavingTrack = (relatedTarget: EventTarget | null): void => {
    if (!(relatedTarget instanceof Node) || trackRef.current?.contains(relatedTarget) !== true) {
      setPreviewHref(null);
    }
  };

  return (
    <span ref={trackRef} className="site-nav-links">
      <span ref={sliderRef} className="site-nav-slider is-hidden" aria-hidden="true" />
      {items.map((item) => {
        const isCurrent = pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            ref={(node) => {
              if (node === null) {
                linkRefs.current.delete(item.href);
              } else {
                linkRefs.current.set(item.href, node);
              }
            }}
            className={`site-nav-link${activeHref === item.href ? " is-active" : ""}`}
            aria-current={isCurrent ? "page" : undefined}
            onMouseEnter={() => setPreviewHref(item.href)}
            onMouseLeave={(event) => clearPreviewWhenLeavingTrack(event.relatedTarget)}
            onFocus={() => setPreviewHref(item.href)}
            onBlur={(event) => clearPreviewWhenLeavingTrack(event.relatedTarget)}
          >
            {item.label}
          </Link>
        );
      })}
    </span>
  );
}
