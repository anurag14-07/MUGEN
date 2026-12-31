import type { IssueData } from "./data";

const PLACEHOLDER_LINE = /^(?:no response|nothing to report|n\/a|none)$/i;

function stripMarkdown(raw: string): string {
  let text = raw.replace(/\r\n?/g, "\n");
  text = text.replace(/<!--[\s\S]*?-->/g, " ");
  // Drop Markdown code fence lines (including the optional language tag).
  text = text.replace(/^[ \t]*(?:```|~~~).*$/gm, " ");
  // Keep link and image text, drop their URLs.
  text = text.replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1");
  text = text.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1");
  text = text.replace(/<((?:https?|mailto):[^>\s]+)>/g, "$1");
  // Drop raw HTML tags.
  text = text.replace(/<\/?[a-zA-Z][^>]*>/g, " ");
  // Strip block syntax at the start of lines.
  text = text.replace(/^[ \t]{0,3}#{1,6}[ \t]+/gm, "");
  text = text.replace(/^[ \t]{0,3}>[ \t]?/gm, "");
  text = text.replace(/^[ \t]{0,3}(?:[-*+]|\d+[.)])[ \t]+/gm, "");
  text = text.replace(/^[ \t]{0,3}(?:[-*_][ \t]*){3,}$/gm, " ");
  // Inline code, emphasis and strikethrough markers.
  text = text.replace(/`+([^`]*)`+/g, "$1");
  text = text.replace(/\*\*([^*]+)\*\*/g, "$1");
  text = text.replace(/__([^_]+)__/g, "$1");
  text = text.replace(/~~([^~]+)~~/g, "$1");
  text = text.replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s).,!?:;]|$)/g, "$1$2");
  text = text.replace(/(^|[\s(])_([^_\n]+)_(?=[\s).,!?:;]|$)/g, "$1$2");

  const lines = text
    .split("\n")
    .map((line) => line.replace(/[ \t]+/g, " ").trim())
    .filter((line) => {
      if (line.length === 0) return false;
      const bare = line.replace(/^[*_`~]+|[*_`~]+$/g, "").trim();
      return bare.length > 0 && !PLACEHOLDER_LINE.test(bare);
    });
  return lines.join("\n").trim();
}

/**
 * Turns a stored GitHub issue body (raw Markdown, up to 2,000 chars) into
 * readable plain text for issue cards and the issue dialog. Returns an empty
 * string for empty bodies and GitHub form placeholders like `_No response_`.
 */
export function cleanIssueText(raw: string | null | undefined, maxLength?: number): string {
  if (raw === null || raw === undefined) return "";
  const cleaned = stripMarkdown(raw);
  if (cleaned.length === 0) return "";
  if (maxLength !== undefined && cleaned.length > maxLength) {
    const limit = Math.max(1, maxLength - 1);
    return `${cleaned.slice(0, limit).trimEnd()}…`;
  }
  return cleaned;
}

/** User-facing explanation of where an issue rating came from. */
export function ratingSourceNote(source: IssueData["ratingSource"]): string {
  switch (source) {
    case "manual":
      return "Rated by a MUGEN curator.";
    case "ai":
      return "Rated automatically from the issue's title, labels, and description.";
    case "label":
      return "Rated from the issue's labels.";
    case "heuristic":
      return "Rated automatically from the issue's title, labels, description, and activity.";
    case "calibrated":
      return "Rated from merged contribution outcomes.";
    default:
      return "Rated from the issue's labels, description, and activity.";
  }
}
