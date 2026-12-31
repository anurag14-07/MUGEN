import type { MetadataRoute } from "next";
import { getAllListedRepos } from "@/lib/data";
import { canonicalUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

export function generateSitemaps(): Array<{ id: string }> {
  return [{ id: "repos" }];
}

export default async function sitemap({
  id,
}: {
  id: Promise<string>;
}): Promise<MetadataRoute.Sitemap> {
  await id;
  const repos = await getAllListedRepos();
  return [
    { url: canonicalUrl("/"), changeFrequency: "daily" as const, priority: 1 },
    { url: canonicalUrl("/projects"), changeFrequency: "daily" as const, priority: 0.9 },
    { url: canonicalUrl("/issues"), changeFrequency: "daily" as const, priority: 0.8 },
    { url: canonicalUrl("/about"), changeFrequency: "monthly" as const, priority: 0.4 },
    { url: canonicalUrl("/how-points-work"), changeFrequency: "monthly" as const, priority: 0.4 },
    ...repos.map((repo) => ({
      url: canonicalUrl(`/repos/${repo.owner}/${repo.name}`),
      lastModified: repo.pushedAt ?? undefined,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];
}
