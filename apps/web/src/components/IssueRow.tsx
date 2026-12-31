"use client";

import { useRef, useState } from "react";
import type { IssueData } from "../lib/data";
import { formatNumber, relativeTime } from "../lib/format";
import { cleanIssueText } from "../lib/issue-text";
import { IssueDialog } from "./IssueDialog";

interface IssueRowProps {
  readonly issue: IssueData;
  readonly showRepo?: boolean;
  readonly pointsEligible?: boolean;
}

export function IssueRow({ issue, showRepo = false, pointsEligible = true }: IssueRowProps) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  const closeDialog = (): void => {
    setOpen(false);
    triggerRef.current?.focus();
  };

  const excerpt = cleanIssueText(issue.bodyExcerpt, 240);

  return (
    <>
      <article className="issue-row" id={`issue-${issue.id}`}>
        <div className="issue-main">
          <h3>
            <button
              ref={triggerRef}
              type="button"
              className="issue-row-open"
              aria-haspopup="dialog"
              aria-expanded={open}
              onClick={() => setOpen(true)}
            >
              {showRepo ? <span className="issue-repo mono">{issue.repoFullName} · </span> : null}
              {issue.title}
            </button>
          </h3>
          {excerpt.length > 0 ? <p className="issue-excerpt">{excerpt}</p> : null}
          {!pointsEligible ? <p className="issue-excerpt mono">No EXP for this repo</p> : null}
          <ul className="issue-meta mono" aria-label="Issue facts">
            <li>#{issue.number}</li>
            <li>{formatNumber(issue.commentsCount)} comments</li>
            <li>{relativeTime(issue.githubCreatedAt)}</li>
            {showRepo && issue.primaryLanguage !== null ? <li>{issue.primaryLanguage}</li> : null}
          </ul>
          <ul className="labels" aria-label="Labels">
            <li className="rating-chip-item">
              <span className="chip rating-chip">
                {issue.rating} rating · {issue.points} EXP
              </span>
            </li>
            {issue.labels.slice(0, 6).map((label, index) => {
              return (
                // biome-ignore lint/suspicious/noArrayIndexKey: server-rendered label list, never reordered; index disambiguates repeated labels
                <li key={`${label}-${index}`} className="chip chip-label">
                  {label}
                </li>
              );
            })}
          </ul>
        </div>
      </article>
      {open ? (
        <IssueDialog issue={issue} pointsEligible={pointsEligible} onClose={closeDialog} />
      ) : null}
    </>
  );
}
