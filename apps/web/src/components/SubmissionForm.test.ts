import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({
  default: (props: { href: string; children?: ReactNode; [key: string]: unknown }) => {
    const { href, children, ...rest } = props;
    return createElement("a", { href, ...rest }, children);
  },
}));

import { SubmissionForm } from "./SubmissionForm";

describe("SubmissionForm", () => {
  const html = renderToStaticMarkup(createElement(SubmissionForm, { submitterLogin: "octocat" }));

  it("does not ask for a project name", () => {
    expect(html).not.toContain("Project name");
    expect(html).not.toContain('name="projectName"');
    expect(html).not.toContain("submission-project-name");
    expect(html).not.toContain("What should contributors see?");
  });

  it("renders only the GitHub link, description and wanted support fields", () => {
    expect(html).toContain('name="repoUrl"');
    expect(html).toContain('name="description"');
    expect(html).toContain('name="wantedSupport"');
    expect(html.match(/name="/g)?.length).toBe(3);
    expect(html).not.toContain("style=");
  });
});
