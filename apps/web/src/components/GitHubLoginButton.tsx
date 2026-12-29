"use client";

import { type MouseEvent, useRef } from "react";
import { signInWithGitHub } from "@/app/login/actions";

function GitHubMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" className="site-nav-github">
      <path
        fill="currentColor"
        d="M12 1.27a11 11 0 0 0-3.48 21.46c.55.09.73-.28.73-.55v-1.84c-3.03.64-3.67-1.46-3.67-1.46-.55-1.29-1.28-1.65-1.28-1.65-.92-.65.1-.65.1-.65 1.1 0 1.73 1.1 1.73 1.1.92 1.65 2.57 1.2 3.21.92a2.16 2.16 0 0 1 .64-1.47c-2.47-.27-5.04-1.19-5.04-5.5 0-1.1.46-2.1 1.2-2.84a3.76 3.76 0 0 1 0-2.93s.91-.28 3.11 1.1a10.7 10.7 0 0 1 5.5 0c2.1-1.38 3.02-1.1 3.02-1.1a3.76 3.76 0 0 1 0 2.93c.83.74 1.2 1.74 1.2 2.94 0 4.21-2.57 5.13-5.04 5.4.45.37.82.92.82 2.02v3.03c0 .27.18.64.73.55A11 11 0 0 0 12 1.27"
      />
    </svg>
  );
}

/**
 * Signed-out header CTA using the supplied black pill with a blue radial fill
 * that spreads from the cursor on hover and a periodic diagonal shine sweep.
 * The OAuth callback URL stays a validated same-origin form field.
 */
export function GitHubLoginButton() {
  const buttonRef = useRef<HTMLButtonElement | null>(null);

  const setOrigin = (event: MouseEvent<HTMLButtonElement>): void => {
    const button = buttonRef.current;
    if (button === null) return;
    const rect = button.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;
    button.style.setProperty("--spread-x", `${x.toFixed(1)}%`);
    button.style.setProperty("--spread-y", `${y.toFixed(1)}%`);
  };

  return (
    <form action={signInWithGitHub} className="site-nav-login-form">
      <input type="hidden" name="callbackUrl" value="/dashboard" />
      <button
        ref={buttonRef}
        type="submit"
        className="site-nav-cta"
        aria-label="GitHub login"
        onMouseEnter={setOrigin}
        onMouseMove={setOrigin}
      >
        <GitHubMark />
        <span>GitHub login</span>
      </button>
    </form>
  );
}
