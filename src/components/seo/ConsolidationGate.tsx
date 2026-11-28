import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { isConsolidatedPath } from "@/lib/seo/consolidatedLinks";

/** /{treatment}-in-{city}: a city combo only when the city is a combo city (checked lazily). */
const COMBO_SHAPE = /^\/[a-z0-9-]+-in-[a-z0-9-]+\/?$/;

/**
 * In-app navigation to a consolidated template page (301, 2026-11-28) hands
 * the URL to the server, whose middleware answers with the 301 to the page
 * that replaced it. Client-side routing would otherwise still render the thin
 * page for a stale internal link.
 *
 * The first render is skipped: on a direct load the server has already had
 * its chance, so reloading would only loop where no middleware runs (local
 * dev, a static preview). Production builds only, for the same reason.
 */
export function ConsolidationGate() {
  const { pathname, search, hash } = useLocation();
  const firstRender = useRef(true);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    if (!import.meta.env.PROD) return;
    let cancelled = false;
    const handOff = () => {
      if (!cancelled) window.location.replace(pathname + search + hash);
    };
    if (isConsolidatedPath(pathname)) {
      handOff();
    } else if (COMBO_SHAPE.test(pathname)) {
      // The combo city list lives in the seoPageConfig chunk; only load it
      // for paths shaped like a combo.
      void Promise.all([import("@/data/seoPageConfig"), import("@/lib/seo/consolidation.mjs")]).then(
        ([{ topCities }, { createConsolidator }]) => {
          const combos = createConsolidator({
            comboCities: new Map(topCities.map((c) => [c.slug, { stateSlug: c.stateSlug }])),
          });
          if (combos.matches(pathname)) handOff();
        },
      );
    }
    return () => {
      cancelled = true;
    };
  }, [pathname, search, hash]);

  return null;
}
