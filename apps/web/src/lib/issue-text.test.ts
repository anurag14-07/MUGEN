import { describe, expect, it } from "vitest";
import { cleanIssueText, ratingSourceNote } from "./issue-text";

describe("cleanIssueText", () => {
  it("strips Markdown headings, fences, backticks, links and emphasis", () => {
    const raw = [
      "### Current Behavior",
      "",
      "The parser fails on `null` input. See [the docs](https://example.com/docs).",
      "",
      "```java",
      "int x = parse(null);",
      "```",
      "",
      "_No response_",
    ].join("\n");
    const cleaned = cleanIssueText(raw);
    expect(cleaned).not.toContain("###");
    expect(cleaned).not.toContain("```");
    expect(cleaned).not.toContain("`");
    expect(cleaned).not.toContain("https://example.com/docs");
    expect(cleaned).not.toContain("No response");
    expect(cleaned).toContain("Current Behavior");
    expect(cleaned).toContain("The parser fails on null input.");
    expect(cleaned).toContain("See the docs.");
    expect(cleaned).toContain("int x = parse(null);");
  });

  it("returns an empty string for null, whitespace and placeholder bodies", () => {
    expect(cleanIssueText(null)).toBe("");
    expect(cleanIssueText("   \n\t")).toBe("");
    expect(cleanIssueText("_No response_")).toBe("");
    expect(cleanIssueText("<!-- template -->\n_N/A_")).toBe("");
  });

  it("caps long text with an ellipsis", () => {
    const cleaned = cleanIssueText("a".repeat(400), 50);
    expect(cleaned).toHaveLength(50);
    expect(cleaned.endsWith("…")).toBe(true);
  });

  it("drops list markers and blockquote markers", () => {
    expect(cleanIssueText("- one\n- two\n> quoted")).toBe("one\ntwo\nquoted");
  });
});

describe("ratingSourceNote", () => {
  it("explains each rating source in plain language", () => {
    expect(ratingSourceNote("manual")).toContain("curator");
    expect(ratingSourceNote("label")).toContain("labels");
    expect(ratingSourceNote("heuristic")).toContain("automatically");
    expect(ratingSourceNote("ai")).toContain("automatically");
    expect(ratingSourceNote("calibrated")).toContain("merged");
  });
});
