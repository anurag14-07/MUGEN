"use client";

import Link from "next/link";
import { type KeyboardEvent, type MouseEvent, useEffect, useId, useRef } from "react";
import type { IssueData } from "../lib/data";
import { formatNumber, relativeTime } from "../lib/format";
import { AssignIssueButton } from "./AssignIssueButton";

interface IssueDialogProps {
  readonly issue: IssueData;
  readonly pointsEligible?: boolean;
  readonly onClose: () => void;
}

/**
 * Same-page issue detail dialog opened by clicking an issue card. Uses the
 * native `<dialog>` element for the top layer, Escape handling, inert
 * background and focus restoration without adding a dependency. Description
 * text comes from the stored `bodyExcerpt`; visitor requests never call GitHub.
 */
export function IssueDialog({ issue, pointsEligible = true, onClose }: IssueDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();
  const descriptionHeadingId = useId();
  const descriptionId = useId();
  const [owner, name] = issue.repoFullName.split("/", 2) as [string, string];
  const githubUrl = `https://github.com/${issue.repoFullName}/issues/${issue.number}`;
  const description = issue.bodyExcerpt?.trim() ?? "";

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog === null) return;
    if (!dialog.open) dialog.showModal();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  const closeDialog = (): void => {
    const dialog = dialogRef.current;
    if (dialog?.open) {
      dialog.close();
      return;
    }
    onClose();
  };

  const handleBackdropClick = (event: MouseEvent<HTMLDialogElement>): void => {
    if (event.target === event.currentTarget) closeDialog();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDialogElement>): void => {
    if (event.key === "Escape") {
      event.preventDefault();
      closeDialog();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="issue-dialog"
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onClose={onClose}
      onClick={handleBackdropClick}
      onKeyDown={handleKeyDown}
    >
      <div className="issue-dialog-panel">
        <header className="issue-dialog-head">
          <div className="issue-dialog-kicker mono">
            <Link className="issue-dialog-repo" href={`/repos/${owner}/${name}`}>
              {issue.repoFullName}
            </Link>
            <span aria-hidden="true">·</span>
            <span>#{issue.number}</span>
          </div>
          <button
            type="button"
            className="issue-dialog-close"
            aria-label="Close issue details"
            onClick={closeDialog}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </svg>
          </button>
        </header>

        <h2 id={titleId} className="issue-dialog-title">
          {issue.title}
        </h2>

        <ul className="issue-meta mono" aria-label="Issue facts">
          <li>#{issue.number}</li>
          <li>{formatNumber(issue.commentsCount)} comments</li>
          <li>{relativeTime(issue.githubCreatedAt)}</li>
          {issue.primaryLanguage !== null ? <li>{issue.primaryLanguage}</li> : null}
        </ul>

        <section className="issue-dialog-rating" aria-label="Issue rating">
          <div className="issue-dialog-rating-head">
            <span className="chip rating-chip">
              {issue.rating} rating · {issue.points} EXP
            </span>
            <span className="issue-dialog-rating-source mono">source: {issue.ratingSource}</span>
          </div>
          {issue.ratingReasons.length > 0 ? (
            <ul className="issue-dialog-reasons">
              {issue.ratingReasons.map((reason, index) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: server-rendered explanation list, never reordered; index disambiguates repeated text
                <li key={`${reason}-${index}`}>{reason}</li>
              ))}
            </ul>
          ) : (
            <p className="issue-dialog-rating-empty">No rating explanation was recorded.</p>
          )}
        </section>

        {issue.labels.length > 0 ? (
          <ul className="labels issue-dialog-labels" aria-label="Labels">
            {issue.labels.map((label, index) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: server-rendered label list, never reordered; index disambiguates repeated labels
              <li key={`${label}-${index}`} className="chip chip-label">
                {label}
              </li>
            ))}
          </ul>
        ) : null}

        <section className="issue-dialog-description" aria-labelledby={descriptionHeadingId}>
          <h3 id={descriptionHeadingId} className="issue-dialog-section-title">
            Description
          </h3>
          {description.length > 0 ? (
            <p id={descriptionId} className="issue-dialog-body">
              {description}
            </p>
          ) : (
            <p id={descriptionId} className="issue-dialog-body issue-dialog-body-empty">
              No description was recorded for this issue.
            </p>
          )}
        </section>

        <footer className="issue-dialog-actions">
          <AssignIssueButton
            issueId={issue.id}
            disabled={!pointsEligible}
            disabledReason="No EXP for this repo"
          />
          <a className="btn btn-open-issue" href={githubUrl} target="_blank" rel="noreferrer">
            <span>Open issue</span>
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M14 3h7v7" />
              <path d="M10 14 21 3" />
              <path d="M21 14v7H3V3h7" />
            </svg>
          </a>
        </footer>
      </div>
    </dialog>
  );
}
