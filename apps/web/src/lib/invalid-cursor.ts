/**
 * Recognises malformed or expired keyset pagination cursors thrown by
 * `@osquest/db`. Public list pages catch this and restart from the first page
 * instead of surfacing an error screen.
 */
export function isInvalidCursorError(error: unknown): boolean {
  return error instanceof Error && error.name === "InvalidCursorError";
}
