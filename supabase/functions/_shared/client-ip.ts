// The caller's network address, for request limits and abuse checks.
//
// Supabase's edge sets cf-connecting-ip and x-real-ip itself on every request. Checked on production on
// 2026-12-23: a request that carries its own cf-connecting-ip is refused by Cloudflare (error 1000), and
// a made-up x-real-ip is overwritten.
//
// x-forwarded-for is never read. It reaches a function exactly as the caller wrote it, so anyone could
// look like a new visitor on every request and walk past a per-address limit.

export function clientIp(req: Request): string | null {
  return req.headers.get("cf-connecting-ip")?.trim() || req.headers.get("x-real-ip")?.trim() || null;
}
