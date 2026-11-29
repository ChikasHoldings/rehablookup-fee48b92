/**
 * Vercel Edge Middleware — RehabLookup
 *
 * CORE INVARIANT (May 2026 — Phase 5):
 *   A non-crawler request (every human browser, on first load OR refresh, in
 *   ANY circumstance) is ALWAYS rewritten to the SPA. Humans must NEVER be
 *   served a prerendered SEO .html shell — that shell is a stripped-down,
 *   design-divergent page meant only for crawlers, and serving it to humans
 *   caused the "the design switches on reload" bug. Only `isCrawler` branches
 *   may return prerenderRewrite()/og-share/notFound responses; every other
 *   path must fall through to the human SPA handler at the bottom.
 *   The /center/* and /resources/* (article) handlers previously served the
 *   prerendered .html to everyone (no isCrawler gate) — that was the bug.
 *
 * ROUTING FIX (May 2026 — Phase 4):
 *   Soft 404 fix for /center/* routes. Non-existent facility slugs now return
 *   HTTP 404 with a noindex HTML body to Googlebot, preventing crawl budget
 *   waste on dead facility pages.
 *
 * ROUTING FIX (May 2026 — Phase 1):
 *
 * ROOT CAUSE OF TRAFFIC COLLAPSE (4k → 9 daily users):
 *   `cleanUrls: true` in vercel.json forced Vercel to look up dist/<path>.html
 *   for every clean URL. When the middleware returned `next()` for Googlebot
 *   on a non-prerendered path, Vercel found no .html file and returned a hard
 *   404. The SPA fallback rewrite (/(.*) → /index.html) only applied to human
 *   requests that the middleware rewrote to "/". Result: 28,814 valid routes
 *   returned 404 to Googlebot — all near-me, rehab-marketing, treatment-types,
 *   search-results, etc.
 *
 * THE FIX:
 *   `cleanUrls` has been removed from vercel.json. Without it, Vercel's
 *   file-serving order is:
 *     1. Exact file match in dist/ (e.g., dist/about.html for /about)
 *     2. Middleware rewrites (this file)
 *     3. SPA fallback rewrite: /(.*) → /index.html
 *
 *   The middleware now EXPLICITLY rewrites crawlers to the .html file for
 *   prerendered paths (instead of relying on cleanUrls to auto-resolve them),
 *   and rewrites crawlers to /index.html for non-prerendered paths (so React
 *   can set the correct canonical on hydration).
 *
 * ROUTING TABLE:
 *   Request type                  Action                    Result
 *   ─────────────────────────────────────────────────────────────────────────
 *   Any → "/"                     next()                    dist/index.html
 *   Any → retired /account,       301 → /search-results     Permanent redirect
 *     /my-account, /seeker                                  (see stage-3 block)
 *   Crawler + prerendered path    rewrite(<path>.html)      Static HTML, correct canonical
 *   Crawler + not prerendered     rewrite(/index.html)      SPA shell, React sets canonical
 *   Social crawler + article      rewrite(og-share fn)      OG-tagged HTML for social cards
 *   Human visitor                 rewrite(/)                SPA shell, GA/Pixel fire
 *
 * CANONICAL STRATEGY:
 *   - Prerendered pages: canonical is baked into the static HTML at build time.
 *   - Non-prerendered pages: React's <SEO> component (react-helmet-async) sets
 *     the canonical from window.location.pathname on hydration.
 *   - NEVER rewrite non-prerendered crawlers to "/" — that serves the homepage
 *     canonical to Googlebot, causing mass de-indexing as duplicates.
 */

import { rewrite, next } from "@vercel/edge";
// .js extension is required for Vercel's edge middleware build —
// it uses moduleResolution: node16/nodenext which enforces explicit
// extensions in ESM imports. TypeScript resolves the .js back to
// prerender-manifest.ts at build time.
import { PRERENDERED_PATHS } from "./prerender-manifest.js";
import { PROVIDER_ARTICLE_SLUGS, SPA_CATCHALL_PREFIXES, SPA_ROUTE_PATTERNS } from "./spa-routes.js";
import { CRAWLER_REDIRECTS } from "./crawler-redirects.js";
import { createRetiredMatcher } from "./src/lib/seo/retired.mjs";
import { COUNTY_SLUG_ALIASES } from "./src/data/countySlugAliases.mjs";
import { legacyTreatmentStateTarget } from "./src/lib/seo/legacyTreatmentState.mjs";
import { topCities } from "./src/data/seoPageConfig.js";

export const config = {
  matcher: [
    "/",
    "/((?!_next/|_vercel/|api/|assets/|favicon|robots\\.txt|sitemap|.*\\.).*)",
  ],
};

const PRERENDERED = new Set(PRERENDERED_PATHS);
const KNOWN_PROVIDER_ARTICLES = new Set(PROVIDER_ARTICLE_SLUGS);

/**
 * Is there a published /resources article with this slug? Asks the database
 * (blog_articles; row-level security exposes published rows only) with the
 * public key the browser app uses. true / false, or null when it cannot tell
 * (no config, timeout, error): the caller then serves the SPA shell as before,
 * so an outage never turns a real article into a 404.
 */
async function publishedArticleExists(slug: string): Promise<boolean | null> {
  const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env ?? {};
  const base = env.VITE_SUPABASE_URL || env.SUPABASE_URL;
  const key = env.VITE_SUPABASE_PUBLISHABLE_KEY || env.SUPABASE_ANON_KEY;
  if (!base || !key || !/^[a-z0-9-]+$/.test(slug)) return null;
  try {
    const res = await fetch(
      `${base}/rest/v1/blog_articles?select=slug&status=eq.published&slug=eq.${encodeURIComponent(slug)}&limit=1`,
      { headers: { apikey: key, Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(2000) },
    );
    if (!res.ok) return null;
    const rows = (await res.json()) as unknown[];
    return Array.isArray(rows) ? rows.length > 0 : null;
  } catch {
    return null;
  }
}

// What the React app can render (generated from src/App.tsx and SmartCatchAll
// by scripts/generate-spa-routes.mjs). A crawler request that is neither
// prerendered nor renderable is a URL that does not exist.
const SPA_ROUTES = SPA_ROUTE_PATTERNS.map((source) => new RegExp(source));
function appCanRender(pathname: string): boolean {
  const p = pathname.replace(/\/+$/, "") || "/";
  return SPA_ROUTES.some((re) => re.test(p)) || SPA_CATCHALL_PREFIXES.some((prefix) => p.startsWith(prefix));
}

// Deleted pages (owner decision 2026-11-28: "build them correctly or delete
// them" - no redirect, no noindex). Every path in a deleted family answers 410
// Gone for everyone; see src/lib/seo/retired.mjs. Redirects remain only where
// the same content moved to a new address (vercel.json).
const isRetired = createRetiredMatcher({
  comboCities: new Map(topCities.map((c) => [c.slug, { stateSlug: c.stateSlug }])),
});

// Search engines, social previews and AI search/assistant agents. None of the
// AI agents execute JavaScript reliably, so they must receive the prerendered
// (snapshot) HTML rather than the empty SPA shell.
const CRAWLER_UA =
  /(googlebot|bingbot|bingpreview|yandex|duckduckbot|duckassistbot|baiduspider|slurp|applebot|petalbot|sogou|exabot|facebot|facebookexternalhit|twitterbot|linkedinbot|pinterestbot|slackbot|telegrambot|whatsapp|discordbot|embedly|quora link preview|redditbot|tumblr|vkshare|w3c_validator|ahrefsbot|semrushbot|mj12bot|dotbot|rogerbot|screaming frog|gptbot|chatgpt-user|oai-searchbot|claudebot|claude-user|claude-searchbot|anthropic-ai|perplexitybot|perplexity-user|meta-externalagent|meta-externalfetcher|amazonbot|mistralai-user|youbot|cohere-ai|ccbot|google-inspectiontool|adsbot-google|mediapartners-google|bytespider|googleother)/i;

// Crawler snapshot of the homepage (scripts/render-crawler-snapshots.mjs).
// The build always writes this file — the rendered homepage, or a copy of the
// SPA shell if rendering was unavailable — so the rewrite never 404s.
const HOME_SNAPSHOT_PATH = "/_crawler-home.html";

// Pages that exist only as static HTML in public/ (no React route).
const STATIC_ONLY_PAGES = new Set(["/notice-of-privacy-practices", "/site-index"]);

// Social media crawlers that fetch OG/Twitter cards. Articles have
// pre-rendered static HTML files at dist/resources/<slug>.html with correct
// article-specific OG images. Social crawlers fall back to og-share for any
// articles not yet pre-rendered (e.g., newly published articles).
const SOCIAL_CRAWLER_UA =
  /(facebookexternalhit|facebot|twitterbot|linkedinbot|pinterest|slackbot|telegrambot|whatsapp|discordbot|embedly|quora link preview|redditbot|tumblr|vkshare|skypeuripreview|nuzzel|bitlybot|flipboard|outbrain|iframely)/i;

const OG_SHARE_URL =
  "https://mldbxpntzcjalgjmwnqa.supabase.co/functions/v1/og-share";

/**
 * Returns true if the pathname is a /center/<slug> route.
 * These are facility profile pages — only approved facilities have
 * prerendered HTML files. All other /center/* slugs are soft 404s.
 */
function isCenterRoute(pathname: string): boolean {
  return /^\/center\/[a-z0-9-]+\/?$/.test(pathname);
}

/**
 * Returns true if the pathname is a dynamic route that should return 404
 * to Googlebot when not found in the prerender manifest.
 * These are routes where non-existent slugs cause soft 404s.
 */
function isDynamicSoftRoute(pathname: string): boolean {
  // /resources/{slug} - article routes (handled separately)
  // /rehab-centers/{state}/{city} - state/city pages
  if (/^\/rehab-centers\/[a-z0-9-]+(\/[a-z0-9-]+)*\/?$/.test(pathname)) return true;
  // /insurance/{provider}/{state} - insurance pages
  if (/^\/insurance\/[a-z0-9-]+(\/[a-z0-9-]+)*\/?$/.test(pathname)) return true;
  // /rehab-marketing/{state} - marketing pages
  if (/^\/rehab-marketing\/[a-z0-9-]+(\/[a-z0-9-]+)*\/?$/.test(pathname)) return true;
  // /treatment-types/{type}/{state}/{city} - treatment type pages
  if (/^\/treatment-types\/[a-z0-9-]+(\/[a-z0-9-]+)*\/?$/.test(pathname)) return true;
  // /detox-centers/{state} - detox center pages
  if (/^\/detox-centers\/[a-z0-9-]+(\/[a-z0-9-]+)*\/?$/.test(pathname)) return true;
  return false;
}

/**
 * Minimal HTML 404 response for Googlebot on non-existent dynamic pages.
 * Returns a proper HTTP 404 status with noindex so Google stops crawling
 * dead slugs and doesn't waste crawl budget.
 */
function notFoundResponse(pathname: string): Response {
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="robots" content="noindex, nofollow" />
  <title>Page Not Found | RehabLookup</title>
  <meta name="description" content="This page is no longer available." />
</head>
<body>
  <h1>Page Not Found</h1>
  <p>The page you requested (${pathname}) is no longer available.</p>
  <p><a href="/rehab-centers">Browse all rehab centers</a></p>
</body>
</html>`;
  return new Response(html, {
    status: 404,
    headers: { "Content-Type": "text/html; charset=utf-8", "X-Robots-Tag": "noindex, nofollow" },
  });
}

/**
 * 410 Gone for a deleted page (src/lib/seo/retired.mjs), for crawlers and
 * visitors alike: the page was removed on purpose and is not coming back at
 * this address. Links lead to pages that exist.
 */
function goneResponse(): Response {
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Page Removed | RehabLookup</title>
  <style>body{font-family:Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#1a2b4a;max-width:640px;margin:64px auto;padding:0 20px;line-height:1.6}a{color:#1B365D;font-weight:600}</style>
</head>
<body>
  <h1>This page has been removed</h1>
  <p>The page you requested is no longer part of RehabLookup.</p>
  <p><a href="/search-results">Search treatment centers</a> &middot; <a href="/locations">Browse by location</a> &middot; <a href="/resources">Recovery resources</a></p>
</body>
</html>`;
  return new Response(html, {
    status: 410,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}

/**
 * Minimal HTML 404 response for Googlebot on non-existent facility pages.
 * Returns a proper HTTP 404 status with noindex so Google stops crawling
 * dead facility slugs and doesn't waste crawl budget.
 */
function centerNotFoundResponse(): Response {
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="robots" content="noindex, nofollow" />
  <title>Facility Not Found | RehabLookup</title>
  <meta name="description" content="This rehab facility page is no longer available." />
</head>
<body>
  <h1>Facility Not Found</h1>
  <p>This rehab center page is no longer available or has not been approved yet.</p>
  <p><a href="/rehab-centers">Browse all rehab centers</a></p>
</body>
</html>`;
  return new Response(html, {
    status: 404,
    headers: { "Content-Type": "text/html; charset=utf-8", "X-Robots-Tag": "noindex, nofollow" },
  });
}

/**
 * Retired consumer-account namespaces (directory cutover stage 3).
 *
 * RehabLookup no longer has seeker accounts, so /account/*, /my-account/* and
 * /seeker/* must never resolve to a 200 — for a crawler or a human. Each of
 * them also carries a `statusCode: 301` entry in vercel.json; this block is
 * the belt-and-braces copy so the retirement holds regardless of whether the
 * platform evaluates config redirects before or after middleware. Both layers
 * name the SAME single-hop destination, so neither ordering can produce a
 * chain or a loop.
 *
 * Matching is prefix-based on a segment boundary so a lookalike public slug
 * (e.g. a hypothetical /accounting-for-rehab-costs) is untouched.
 */
const RETIRED_ACCOUNT_PREFIXES = ["/account", "/my-account", "/seeker"];
const RETIRED_ACCOUNT_DESTINATION = "/search-results";

function isRetiredAccountRoute(pathname: string): boolean {
  const p = pathname.replace(/\/+$/, "") || "/";
  return RETIRED_ACCOUNT_PREFIXES.some(
    (prefix) => p === prefix || p.startsWith(`${prefix}/`),
  );
}

/**
 * Permanent redirect for a retired account URL. The query string rides along
 * so a legacy deep link keeps whatever search intent it carried, and the
 * response is explicitly noindex for any crawler that reads headers on a 301.
 */
function retiredAccountRedirect(url: URL): Response {
  const target = new URL(RETIRED_ACCOUNT_DESTINATION, url);
  target.search = url.search;
  return new Response(null, {
    status: 301,
    headers: {
      Location: target.toString(),
      "X-Robots-Tag": "noindex, nofollow",
      "Cache-Control": "public, max-age=3600",
    },
  });
}

function isArticleRoute(pathname: string): boolean {
  // /resources/{slug}
  if (/^\/resources\/[a-z0-9-]+\/?$/.test(pathname)) return true;
  // /providers/resources/{slug}
  if (/^\/providers\/resources\/[a-z0-9-]+\/?$/.test(pathname)) return true;
  return false;
}

/**
 * Build the explicit rewrite URL for a prerendered path.
 * Without cleanUrls, Vercel will NOT auto-resolve /foo to dist/foo.html.
 * We must rewrite explicitly to the .html file path.
 */
function prerenderRewrite(pathname: string, url: URL): Response {
  const htmlPath = pathname.replace(/\/$/, "") + ".html";
  return rewrite(new URL(htmlPath, url));
}

export default function middleware(request: Request): Response | Promise<Response> {
  const ua = request.headers.get("user-agent") || "";
  const url = new URL(request.url);
  const pathname = url.pathname;

  // Homepage: visitors get the SPA shell; crawlers get the rendered homepage
  // (same React page, captured at build time) instead of an empty shell.
  if (pathname === "/") {
    return CRAWLER_UA.test(ua) ? rewrite(new URL(HOME_SNAPSHOT_PATH, url)) : next();
  }

  // Pages whose React route immediately redirects visitors elsewhere: serve
  // the same move as a 301 (map generated at build by the snapshot step).
  const mirrored = CRAWLER_REDIRECTS[pathname.replace(/\/+$/, "") || "/"];
  if (mirrored) {
    const target = new URL(mirrored, url);
    target.search = url.search;
    return new Response(null, { status: 301, headers: { Location: target.toString(), "Cache-Control": "public, max-age=3600" } });
  }

  // Old app slug for the "best cities" state articles → the slug the
  // prerendered page, the sitemap and now the app all use.
  const bestCities = /^\/rehab-centers\/([a-z-]+)\/articles\/best-cities-in-([a-z-]+)-for-addiction-treatment\/?$/.exec(pathname);
  if (bestCities) {
    const target = new URL(`/rehab-centers/${bestCities[1]}/articles/best-cities-for-addiction-treatment-in-${bestCities[2]}`, url);
    return new Response(null, { status: 301, headers: { Location: target.toString(), "Cache-Control": "public, max-age=3600" } });
  }

  // Short county slugs the app also resolves ("el-paso" for "el-paso-co") are
  // the same page as the canonical slug: one 301, so only one URL is indexed.
  const countyAlias = /^\/rehab-centers\/([a-z-]+)\/county\/([a-z0-9-]+)\/?$/.exec(pathname);
  const countyCanonical = countyAlias && COUNTY_SLUG_ALIASES[`${countyAlias[1]}/${countyAlias[2]}`];
  if (countyCanonical) {
    const target = new URL(`/rehab-centers/${countyAlias[1]}/county/${countyCanonical}`, url);
    target.search = url.search;
    return new Response(null, { status: 301, headers: { Location: target.toString(), "Cache-Control": "public, max-age=3600" } });
  }

  // Legacy treatment × state addresses (/alcohol-rehabilitation-texas): the
  // page moved to /treatment-types/{type}/{state}. One 301 for every client.
  const legacyTreatment = legacyTreatmentStateTarget(pathname);
  if (legacyTreatment) {
    const target = new URL(legacyTreatment, url);
    target.search = url.search;
    return new Response(null, { status: 301, headers: { Location: target.toString(), "Cache-Control": "public, max-age=3600" } });
  }

  // Thin template families → one 301 to the best existing page, for every
  // client (crawlers and visitors alike).
  if (isRetired(pathname)) return goneResponse();

  // Standalone static pages with no React route: serve the HTML file to
  // everyone (the vercel.json rewrite never fires because this middleware
  // rewrites humans to the SPA first, which rendered "not found").
  if (STATIC_ONLY_PAGES.has(pathname.replace(/\/+$/, ""))) {
    return rewrite(new URL(`${pathname.replace(/\/+$/, "")}.html`, url));
  }

  // Retired consumer-account URLs 301 out before any prerender/SPA handling,
  // so they can never be served as an indexable 200 or a soft 404. This runs
  // ahead of the crawler branch on purpose: humans and bots get the same
  // single-hop redirect.
  if (isRetiredAccountRoute(pathname)) {
    return retiredAccountRedirect(url);
  }

  const isCrawler = CRAWLER_UA.test(ua);
  const isSocialCrawler = SOCIAL_CRAWLER_UA.test(ua);

  // ── Article routes (/resources/<slug>, /providers/resources/<slug>) ────────
  if (isArticleRoute(pathname)) {
    if (isCrawler) {
      // Crawlers: prerendered .html if it exists (correct canonical + OG baked
      // in); else social crawlers get a dynamic OG card; else Googlebot gets the
      // SPA shell and React sets the canonical on hydration.
      if (PRERENDERED.has(pathname)) {
        return prerenderRewrite(pathname, url);
      }
      if (isSocialCrawler) {
        const normalized = pathname.replace(/\/+$/, "") || "/";
        return rewrite(`${OG_SHARE_URL}?path=${encodeURIComponent(normalized)}`);
      }
      // Not prerendered. A slug with no article is a 404, not the SPA shell
      // (HTTP 200 + homepage title = soft 404). Provider guides are static
      // data (known at build); /resources articles live in the database and
      // one published since the last deploy has no prerender yet, so ask it.
      const slug = pathname.replace(/\/+$/, "").split("/").pop() ?? "";
      if (pathname.startsWith("/providers/resources/")) {
        return KNOWN_PROVIDER_ARTICLES.has(slug) ? rewrite(new URL("/index.html", url)) : notFoundResponse(pathname);
      }
      return publishedArticleExists(slug).then((exists) =>
        exists === false ? notFoundResponse(pathname) : rewrite(new URL("/index.html", url)),
      );
    }
    // Any non-crawler (every human browser, on first load or refresh, in any
    // circumstance) falls through to the SPA handler below — humans only ever
    // see the live React app, never the prerendered SEO shell.
  }

  // ── Facility profile routes (/center/<slug>) ────────────────────────────
  // Only approved facilities have prerendered HTML files in the manifest.
  // Any /center/* URL not in the manifest is a non-existent or unapproved
  // facility — return HTTP 404 to Googlebot to prevent crawl budget waste.
  if (isCenterRoute(pathname)) {
    if (isCrawler) {
      // Crawlers only: approved facility → prerendered SEO HTML (correct
      // canonical baked in); otherwise a real HTTP 404 with noindex so Google
      // stops crawling dead/unapproved facility slugs.
      if (PRERENDERED.has(pathname)) {
        return prerenderRewrite(pathname, url);
      }
      return centerNotFoundResponse();
    }
    // Human visitors ALWAYS get the SPA — never the stripped-down prerendered
    // SEO shell. React renders the rich CenterProfile for approved facilities,
    // or CenterNotFound (noindex + recovery links) for unapproved/missing
    // slugs. Serving the static .html to humans here was the cause of the
    // "design switches on refresh" bug.
    const target = new URL("/", url);
    target.search = url.search;
    return rewrite(target);
  }

  // ── All other crawler requests ─────────────────────────────────────────────
  if (isCrawler) {
    if (PRERENDERED.has(pathname)) {
      // Pre-rendered .html file exists → rewrite explicitly to it.
      // Correct page-specific canonical is baked into the static HTML.
      return prerenderRewrite(pathname, url);
    }

    // Dynamic route patterns (rehab-centers, insurance, treatment-types, etc.)
    // that are NOT in the prerender manifest → these are non-existent slugs.
    // Return a proper 404 to Googlebot to prevent soft 404s and crawl budget waste.
    if (isDynamicSoftRoute(pathname)) {
      return notFoundResponse(pathname);
    }

    // A URL the app has no route for (a typo, a link to a page that never
    // existed): 404, not the SPA shell. The shell answered 200 with the
    // homepage <title> and "index, follow", a soft 404 that read as a copy of
    // the homepage.
    if (!appCanRender(pathname)) {
      return notFoundResponse(pathname);
    }

    // Bot + no prerender → rewrite to /index.html (SPA shell).
    // React + react-helmet-async sets the correct page-specific canonical
    // on hydration. Google can render JavaScript.
    //
    // CRITICAL: Do NOT rewrite to "/" here. That serves the SPA shell with
    // the homepage canonical (https://rehablookup.com/) hardcoded in
    // index.html, causing Google to classify every non-prerendered page as
    // a duplicate of the homepage — the original cause of the traffic crash.
    return rewrite(new URL("/index.html", url));
  }

  // ── Human visitors ─────────────────────────────────────────────────────────
  // Rewrite to the SPA shell so GA/Pixel always fire on every route.
  const target = new URL("/", url);
  target.search = url.search;
  const response = rewrite(target);

  // 2026-05-20 cache-aggression fix: when the path is NOT prerendered,
  // the SPA shell we just rewrote to will render NotFound (or whatever
  // catch-all logic decides). We do NOT want that 404-feeling response
  // cached for an hour. The vercel.json headers block applies a
  // `max-age=60, s-maxage=3600` to known SEO prefixes (rehab-centers,
  // resources, treatment-types, etc.) — we add a tighter override here
  // so non-prerendered paths only cache for 60s on both browser AND
  // CDN. After 60s the next request revalidates → if a prerendered
  // HTML was published in the interim, the user sees it within 60s
  // instead of waiting up to an hour. Prerendered paths still get
  // their long cache from vercel.json (this block isn't hit for them
  // because the crawler path serves them directly; for humans, the
  // rewrite-to-/ is intentional and the SPA hydrates with the
  // correct content client-side).
  if (!PRERENDERED.has(pathname)) {
    response.headers.set(
      "Cache-Control",
      "public, max-age=60, s-maxage=60, stale-while-revalidate=300",
    );
  }
  return response;
}
