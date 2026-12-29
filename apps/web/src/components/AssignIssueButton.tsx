"use client";

import { type MouseEvent, useRef, useState } from "react";

interface AssignIssueButtonProps {
  readonly issueId: string;
  readonly disabled?: boolean;
  readonly disabledReason?: string;
}

/**
 * Dialog primary claim action, styled with the same metallic-blue treatment
 * as the home "Explore Projects" CTA. Links to /api/claims/start?issue={id},
 * which sends signed-out visitors through GitHub OAuth and records the claim
 * before redirecting to the GitHub issue. Disabled repos explain themselves
 * with a title and adjacent note instead of rendering a dead link.
 */
export function AssignIssueButton({
  issueId,
  disabled = false,
  disabledReason,
}: AssignIssueButtonProps) {
  const linkRef = useRef<HTMLAnchorElement | null>(null);
  const [pending, setPending] = useState(false);

  const setOrigin = (event: MouseEvent<HTMLAnchorElement>): void => {
    const element = linkRef.current;
    if (element === null) return;
    const rect = element.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;
    element.style.setProperty("--spread-x", `${x.toFixed(1)}%`);
    element.style.setProperty("--spread-y", `${y.toFixed(1)}%`);
  };

  if (disabled) {
    return (
      <div className="assign-issue-action">
        <button
          type="button"
          className="explore-metallic-btn"
          disabled
          title={disabledReason}
          aria-disabled="true"
        >
          <span className="btn-label">Assign issue</span>
          <svg
            className="btn-arrow"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M5 12h14" />
            <path d="m13 5 7 7-7 7" />
          </svg>
        </button>
        {disabledReason !== undefined && disabledReason.length > 0 ? (
          <p className="assign-issue-note">{disabledReason}</p>
        ) : null}
      </div>
    );
  }

  return (
    <div className="assign-issue-action">
      <a
        ref={linkRef}
        href={`/api/claims/start?issue=${encodeURIComponent(issueId)}`}
        className="explore-metallic-btn"
        data-testid="work-on"
        aria-busy={pending || undefined}
        onClick={() => setPending(true)}
        onMouseEnter={setOrigin}
        onMouseMove={setOrigin}
      >
        <span className="btn-label">{pending ? "Opening…" : "Assign issue"}</span>
        <svg
          className="btn-arrow"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M5 12h14" />
          <path d="m13 5 7 7-7 7" />
        </svg>
      </a>
    </div>
  );
}
