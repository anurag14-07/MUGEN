import { z } from "zod";
import { PROVISIONAL_GRACE_MS } from "./constants";
import { epochMillisecondsSchema } from "./types";

/** Issue rating lifecycle persisted in `issues.rating_state`. */
export const ISSUE_RATING_STATES = ["pending", "rated", "rating_failed", "manual_review"] as const;
export type IssueRatingState = (typeof ISSUE_RATING_STATES)[number];
export const issueRatingStateSchema = z.enum(ISSUE_RATING_STATES);

export const issuePublicationEligibilityInputSchema = z
  .object({
    ratingState: issueRatingStateSchema,
    firstSyncedAtMs: epochMillisecondsSchema,
    nowMs: epochMillisecondsSchema,
  })
  .strict();

export type IssuePublicationEligibilityInput = z.input<
  typeof issuePublicationEligibilityInputSchema
>;

export interface IssuePublicationEligibilityResult {
  /** True when the issue may appear on public pages. */
  readonly eligible: boolean;
  /** True when pending/rating_failed rows have passed the provisional grace. */
  readonly graceElapsed: boolean;
  readonly reasons: string[];
}

/**
 * Pure public issue eligibility policy.
 *
 * - `rated`: eligible immediately.
 * - `pending` / `rating_failed`: publicly eligible immediately with their
 *   provisional rating so a slow or failing AI rater never hides an approved
 *   repository's issues. Claim readiness is a separate gate (`claimRatingGate`)
 *   that still waits for a final rating or the 24h provisional grace.
 * - `manual_review`: never eligible (hidden until resolved).
 *
 * @example
 * issuePublicationEligibility({
 *   ratingState: "pending",
 *   firstSyncedAtMs: 0,
 *   nowMs: 25 * 3_600_000,
 * }).eligible === true;
 */
export function issuePublicationEligibility(
  input: IssuePublicationEligibilityInput,
): IssuePublicationEligibilityResult {
  const parsed = issuePublicationEligibilityInputSchema.parse(input);
  if (parsed.ratingState === "rated") {
    return {
      eligible: true,
      graceElapsed: true,
      reasons: ["Rating is final; the issue is publicly eligible."],
    };
  }
  if (parsed.ratingState === "manual_review") {
    return {
      eligible: false,
      graceElapsed: false,
      reasons: ["Rating is flagged for manual review and is hidden from public pages."],
    };
  }
  const ageMs = parsed.nowMs - parsed.firstSyncedAtMs;
  if (ageMs > PROVISIONAL_GRACE_MS) {
    return {
      eligible: true,
      graceElapsed: true,
      reasons: [
        `Rating state "${parsed.ratingState}" is provisional and publicly eligible; the ${PROVISIONAL_GRACE_MS / 3_600_000}h grace period has elapsed.`,
      ],
    };
  }
  return {
    eligible: true,
    graceElapsed: false,
    reasons: [
      `Rating state "${parsed.ratingState}" is provisional and publicly eligible within the ${PROVISIONAL_GRACE_MS / 3_600_000}h grace period.`,
    ],
  };
}
