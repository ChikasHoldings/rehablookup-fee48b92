import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { getClaimRank } from "@/lib/facilityPlanSort";
import { rankFacilitiesByProximity } from "@/utils/proximityRanking";

const files = (...dirs: string[]) =>
  execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard", ...dirs], { encoding: "utf8" })
    .split("\n")
    .filter((f) => /\.(ts|tsx|mjs)$/.test(f) && !/__tests__|_tests|\.test\.|integrations\/supabase/.test(f));

/** Code without its comments, which may name what was removed. */
const code = (file: string) => readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, "");

describe("payment never changes a list's order", () => {
  it("ranks the same with and without a paid plan or a Featured flag", () => {
    const paid = { isPro: true, planTier: "pro" as const, featured: true, isFeaturedPaid: true };
    const list = [1, 2, 3].map((n) => ({ id: String(n), name: `Center ${n}`, city: "Austin", state: "Texas", zipCode: "78701", rating: n }));
    const order = (rows: typeof list) => rankFacilitiesByProximity([...rows], null).map((f) => f.id);
    expect(order(list.map((f) => (f.id === "1" ? { ...f, ...paid } : f)))).toEqual(order(list));
    expect(getClaimRank({ isClaimed: true, ...paid })).toBe(getClaimRank({ isClaimed: true }));
  });

  it("compares nothing paid between two centers on a public page", () => {
    // Two centers side by side, as every comparison in this code names them.
    const paid = "(?:isPro|featured|planTier|hasFeaturedSubscription|isFeaturedPaid)\\b";
    const compared = new RegExp(`\\ba\\.${paid}[^;]{0,60}\\bb\\.${paid}|\\bb\\.${paid}[^;]{0,60}\\ba\\.${paid}|\\(a as \\{ (?:isPro|featured|hasFeatured)`);
    expect("Number(!!b.isPro) - Number(!!a.isPro)").toMatch(compared);
    expect(files("src").filter((f) => !/admin/i.test(f) && compared.test(code(f)))).toEqual([]);
  });

  it("gives the ranking score no paid input", () => {
    expect(code("supabase/functions/calculate-ranking-scores/index.ts")).not.toMatch(/pro_boost|facility_subscriptions|isPro/);
  });
});

describe("what we promise facilities", () => {
  it("never offers a better position, a badge or numbers we can't show", () => {
    const banned = /priority (placement|search|ranking|visibility)|\+50 (boost|ranking)|ranking boost|[2-9] ?[x×]'?d? (the )?(profile|inquir|more leads|more views)|(includes?|unlocks?|get|members get)[^.\n]{0,60} verified badge/i;
    const found = files("src", "supabase/functions", "scripts")
      .filter((f) => !/_commercial-truth-copy|check-|data\/testimonials/.test(f))
      .flatMap((f) => code(f).split("\n").filter((l) => banned.test(l) && !/doesn't include the verified badge|RehabLookup Verified badge|verified badge later/i.test(l)).map((l) => `${f}: ${l.trim().slice(0, 140)}`));
    expect(found).toEqual([]);
  });
});
