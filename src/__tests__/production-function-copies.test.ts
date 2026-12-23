// @vitest-environment node
/**
 * Two server functions are kept here exactly as production runs them, because this repository once
 * held a different version of each and a release from it would have undone production:
 *
 *  - stripe-webhook: production runs the version that stops a Pro payment from buying Featured
 *    placement, search ranking or the Verified mark (released 2026-08-16 from pull request 81's
 *    branch). The copy that used to be here still granted both.
 *  - send-password-reset: production emails a 6-digit code (released 2026-05-13). The copy that used
 *    to be here sent a link, which the reset screens no longer accept.
 *
 * If this test fails, the file no longer matches production. Change a fingerprint only in the same
 * change that releases the new file to production. See docs/production-function-copies-2026-12-23.md.
 */
import { describe, expect, it } from "vitest";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const PRODUCTION: Record<string, string> = {
  "supabase/functions/stripe-webhook/index.ts": "2a9caf2a0e06efb53ea1c3b45c0fc311c765775f5fe74dd6f5f5f923244f000b",
  "supabase/functions/send-password-reset/index.ts": "f3f309655ffd0012fd11f4f529fd6d671dedf1fec06f45282aedf22c300072eb",
};

describe("functions kept as production runs them", () => {
  it.each(Object.entries(PRODUCTION))("%s matches production", (file, fingerprint) => {
    const bytes = readFileSync(resolve(process.cwd(), file));
    expect(createHash("sha256").update(bytes).digest("hex")).toBe(fingerprint);
  });
});
