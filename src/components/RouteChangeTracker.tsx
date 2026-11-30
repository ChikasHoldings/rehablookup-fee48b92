import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { resolveContentGroup } from "@/lib/ga";

const MAX_WAIT_MS = 3000;

const normalizePath = (p: string) => (p.replace(/\/+$/, "") || "/").toLowerCase();

/**
 * True once the head reflects the page at `pathname`: the title changed since
 * the navigation started, or a canonical pointing at this path is present.
 */
export function isPageHeadReady(pathname: string, startTitle: string): boolean {
  if (document.title !== startTitle) return true;
  const href = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.href;
  if (!href) return false;
  try {
    return normalizePath(new URL(href, window.location.href).pathname) === normalizePath(pathname);
  } catch {
    return false;
  }
}

/**
 * RouteChangeTracker
 *
 * Fires a GA4 `page_view` event on every navigation, including initial load.
 *
 * index.html disables gtag's auto-page_view via `send_page_view:false`, so
 * this component is the SINGLE source of `page_view` events. That avoids
 * double-counting (auto-fire + this effect) and lets us ship the correct
 * `page_title` after react-helmet-async has committed the title swap.
 *
 * Timing: the page_view waits until the new page's own <title> or canonical
 * is in place (react-helmet-async writes both when the page's <SEO /> mounts).
 * Route pages are lazy chunks, so on a first visit the page mounts after the
 * chunk downloads, and reading document.title one frame after the route
 * change sent the shell's homepage title for every landing page (seen
 * 2026-11-30: dl=/rehab-centers/texas/houston with the homepage dt). Ready
 * means the title differs from the one at navigation time, or a canonical
 * whose path is this route's path exists. Capped at MAX_WAIT_MS, after which
 * it is sent anyway, so a page view is never lost.
 *
 * Mounted inside <BrowserRouter> in App.tsx so `useLocation` works.
 *
 * Each page_view also carries `content_group` (home/facility/city/state/
 * search/treatment_hub/insurance_hub/seeker_panel/etc.) so GA4 reports
 * can slice traffic by section without registering N custom dimensions.
 * Bucket logic lives in `src/lib/ga.ts:resolveContentGroup`.
 */
export function RouteChangeTracker() {
  const location = useLocation();

  useEffect(() => {
    if (typeof window.gtag !== "function") return;

    const path = location.pathname + location.search;
    const startTitle = document.title;
    let sent = false;
    let raf = 0;

    const send = () => {
      if (sent) return;
      sent = true;
      cleanup();
      // Read page_location from <link rel="canonical"> so GA4 page_location
      // matches the URL Google indexes — utm/fbclid/gclid query params and
      // mixed-case path variants collapse into a single canonical URL in
      // the report, rather than fragmenting traffic for the same logical
      // page across N "different" pages. Falls back to window.location.href
      // when the page has no canonical. Enforced by
      // scripts/check-canonical-ga-parity.mjs.
      const canonicalEl = document.querySelector<HTMLLinkElement>(
        'link[rel="canonical"]',
      );
      const pageLocation = canonicalEl?.href || window.location.href;
      window.gtag!("event", "page_view", {
        page_path: path,
        page_location: pageLocation,
        page_title: document.title,
        content_group: resolveContentGroup(location.pathname),
      });
    };

    const check = () => {
      if (isPageHeadReady(location.pathname, startTitle)) send();
    };

    const observer = new MutationObserver(() => {
      cancelAnimationFrame(raf);
      // Next frame: helmet writes title and links in one pass.
      raf = requestAnimationFrame(check);
    });
    observer.observe(document.head, { childList: true, subtree: true, characterData: true, attributes: true });
    const timer = window.setTimeout(send, MAX_WAIT_MS);
    raf = requestAnimationFrame(check);

    function cleanup() {
      observer.disconnect();
      window.clearTimeout(timer);
      cancelAnimationFrame(raf);
    }
    return cleanup;
  }, [location.pathname, location.search]);

  return null;
}
