/**
 * Maximum number of open issues MUGEN syncs per repository.
 * Matches the worker defaults: 25 GraphQL pages of 50 issues, ordered by
 * most recently updated. Repository pages disclose when GitHub reports more.
 */
export const SYNCED_OPEN_ISSUES_LIMIT = 1250;
