import { permanentRedirect } from "next/navigation";
import { z } from "zod";
import type { SearchParamsInput } from "@/lib/filters";

const mySubmissionsRedirectParamsSchema = z.object({
  cursor: z.string().trim().min(1).max(4096).optional().catch(undefined),
});

function firstValue(input: SearchParamsInput, key: string): string | undefined {
  const value = input[key];
  return Array.isArray(value) ? value[0] : value;
}

/**
 * Submission history now lives on `/my-repo` under "Track your projects".
 * Keep old `/my/submissions` links working with a permanent redirect that
 * preserves a valid cursor and jumps to the tracked projects section.
 */
export default async function MySubmissionsRedirectPage({
  searchParams,
}: Readonly<{ searchParams: Promise<SearchParamsInput> }>) {
  const input = await searchParams;
  const value = firstValue(input, "cursor");
  const parsed = mySubmissionsRedirectParamsSchema.parse(
    value !== undefined ? { cursor: value } : {},
  );
  const query =
    parsed.cursor !== undefined ? `?${new URLSearchParams({ cursor: parsed.cursor })}` : "";
  permanentRedirect(`/my-repo${query}#track-your-projects`);
}
