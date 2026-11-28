import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { pillarArticles, topicArticleMatrix } from "@/components/seo/ArticleInterlinks";

// Article sidebars link only real, kept articles: a slug with no article is a
// broken link, and a deleted page answers 410 (src/lib/seo/retired.mjs).
const ROOT = path.resolve(__dirname, "../../../..");
const src = readFileSync(path.join(ROOT, "prerender-manifest.ts"), "utf8");
const KEPT = new Set<string>(JSON.parse(src.slice(src.indexOf("= [") + 2, src.lastIndexOf("]") + 1)));

describe("article interlinks", () => {
  it("every topic slug is a prerendered article", () => {
    const missing = Object.values(topicArticleMatrix).flat().filter((s) => !KEPT.has(`/resources/${s}`));
    expect([...new Set(missing)]).toEqual([]);
  });

  it("every pillar is a prerendered article", () => {
    expect(pillarArticles.filter((p) => !KEPT.has(`/resources/${p.slug}`)).map((p) => p.slug)).toEqual([]);
  });
});
