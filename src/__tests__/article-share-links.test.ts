// @vitest-environment node
/** A shared article link opens the article. Posts made with the old share buttons do too. */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loadEdgeHandler } from "./helpers/edgeFunctionHarness";

const FN = "supabase/functions/og-share/index.ts";
const open = async (path: string, ua: string) => {
  const { handler, supabase } = await loadEdgeHandler(FN, {
    onSelect: () => ({ data: { title: "Signs of relapse", excerpt: "What to look for", image_url: null } }),
  });
  const res = await handler(new Request(`https://stub.functions.local/og-share?path=${encodeURIComponent(path)}`, { headers: { "User-Agent": ua } }));
  return { res, supabase };
};
const PHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1";

describe("links people already shared", () => {
  it.each([PHONE, ""])("send a visitor to the article (%j)", async (ua) => {
    const { res, supabase } = await open("/resources/signs-of-relapse", ua);
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe("https://rehablookup.com/resources/signs-of-relapse");
    expect(supabase.calls).toEqual([]);
  });

  it.each(["//other.example/x", "/@other.example", "/\\other.example", "/x\r\nSet-Cookie: a=b"])("never leave rehablookup.com (%j)", async (path) => {
    const { res } = await open(path, PHONE);
    expect(new URL(res.headers.get("location")!).host).toBe("rehablookup.com");
    expect(res.headers.get("set-cookie")).toBeNull();
  });

  it.each(["facebookexternalhit/1.1", "Twitterbot/1.0", "LinkedInBot/1.0", "Mozilla/5.0 (compatible; Googlebot/2.1)"])("still give %s the article's card", async (ua) => {
    const { res } = await open("/resources/signs-of-relapse", ua);
    expect(res.status).toBe(200);
    expect(await res.text()).toContain('<meta property="og:title" content="Signs of relapse | RehabLookup">');
  });

  it("use the same list of social sites as the site's own routing", () => {
    const list = (file: string) => /const SOCIAL_CRAWLER_UA =\s*(\/.+\/i);/.exec(readFileSync(file, "utf8"))?.[1];
    expect(list(FN)).toBeTruthy();
    expect(list(FN)).toBe(list("middleware.ts"));
  });
});
