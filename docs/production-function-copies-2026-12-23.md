# Two functions saved as production runs them (23 December 2026)

`stripe-webhook` and `send-password-reset` in this repository are now byte-for-byte what production
runs. Before this, the repository held a different version of each, and releasing either one from
`main` would have undone production. Saving them changed nothing in production.

| Function | Production | What `main` held before |
| --- | --- | --- |
| `stripe-webhook` | Version 30, released 16 August 2026. Identical to `supabase/functions/stripe-webhook/index.ts` at commit `bd4912acf0` on the branch of pull request 81 | The version from before that branch. It marked a paying provider's facilities as Featured, added 50 points to their search ranking and read legacy Featured products as Pro |
| `send-password-reset` | Version 12, released 13 May 2026: v2.0.0, which emails a 6-digit code | v1.0.0, which emailed a reset link. The reset screens no longer accept a link |

## Rules for these two files

- **Do not edit `stripe-webhook/index.ts` by hand and do not regenerate it on `main`.** It is a
  generated file. Its source, `entrypoint.ts`, and the generator that builds it exist only on the
  branch of pull request 81. The older `scripts/inline-stripe-webhook-shared.py` on `main` cannot
  rebuild it.
- **The `_shared` modules on `main` are older than the copies inlined in the webhook.** `main`'s
  `_shared/pro-benefits.ts`, `_shared/featured-addon.ts` and `_shared/cancel-subscription.ts` still
  hold the pre-August rules. Other functions that import them are unchanged by this save.
- `src/__tests__/production-function-copies.test.ts` fails if either file stops matching production.
  Change a fingerprint there only in the same change that releases the new file.

## Still open

Pull request 81 is unfinished. Production has its webhook and nothing else from it: the public
facility list still shows Verified only for facilities on Pro, the stored ranking weights still hold
a 50-point Pro boost, and Featured cannot be bought without Pro. Its three database changes were
written against August's database and must not be applied as written.
