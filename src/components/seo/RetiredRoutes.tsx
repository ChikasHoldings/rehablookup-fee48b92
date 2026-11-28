import type { ReactNode } from "react";
import { useLocation } from "react-router-dom";
import NotFound from "@/pages/NotFound";
import { isRetiredPath } from "@/lib/seo/retiredPaths";

/**
 * Deleted pages (owner decision 2026-11-28: build them correctly or delete
 * them). Wraps the app's <Routes>: a deleted path renders the not-found page
 * whatever route would otherwise match, so no thin template page renders
 * in-app. Direct requests never get here: the middleware answers 410 Gone.
 */
export function RetiredRoutes({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  return isRetiredPath(pathname) ? <NotFound /> : <>{children}</>;
}
