import { createRetiredMatcher } from "@/lib/seo/retired.mjs";

/**
 * SPA view of the deleted pages (src/lib/seo/retired.mjs). The middleware
 * answers a direct request with 410 Gone; in-app navigation to one renders the
 * not-found page. City combos (/{treatment}-in-{city}) need the combo city
 * list, which lives in a lazy chunk: SmartCatchAll renders not-found for them.
 */
export const isRetiredPath = createRetiredMatcher();
