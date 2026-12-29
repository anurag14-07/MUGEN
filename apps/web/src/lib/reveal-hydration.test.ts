import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const SRC_DIR = fileURLToPath(new URL("..", import.meta.url));

function collectTsxFiles(dir: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectTsxFiles(fullPath));
      continue;
    }
    if (entry.isFile() && entry.name.endsWith(".tsx") && !entry.name.endsWith(".test.tsx")) {
      files.push(fullPath);
    }
  }
  return files;
}

const REVEAL_TAG_PATTERN = /<[A-Za-z][^>]*\bdata-reveal=[^>]*>/g;

/**
 * ScrollRevealObserver toggles `data-reveal` ancestors with `data-revealed`
 * before React finishes hydrating fragmented server trees. Every reveal target
 * therefore needs `suppressHydrationWarning` on its opening tag so React treats
 * that intentional client-only attribute as expected instead of raising a
 * hydration error (which surfaces the unstyled dev error overlay).
 */
describe("reveal target hydration safety", () => {
  it("marks every data-reveal element with suppressHydrationWarning", () => {
    const files = [
      ...collectTsxFiles(join(SRC_DIR, "app")),
      ...collectTsxFiles(join(SRC_DIR, "components")),
    ];
    const tags = files.flatMap((file) => {
      const text = readFileSync(file, "utf8");
      return text.match(REVEAL_TAG_PATTERN) ?? [];
    });

    expect(tags.length).toBeGreaterThan(100);
    for (const tag of tags) {
      expect(tag, tag.replace(/\s+/g, " ")).toContain("suppressHydrationWarning");
    }
  });
});
