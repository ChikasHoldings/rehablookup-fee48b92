// Shared SEO-page shell — branded header, footer, styles, and CTA strip used
// by every generate-*-html.mjs script.
//
// Why one helper:
//   The original Phase-1 generators each inlined the same minimal
//   <header>RehabLookup</header> + one-line footer. The user called this the
//   "shricked SEO UI". When we upgraded to a branded template (navy header
//   with logo + nav + helpline CTA, 4-column footer, mid-page CTA strip), we
//   needed every generator to ship the same look so the prerendered pages
//   feel like one site.
//
// What this exports:
//   - seoStyles()   → the <style> block (inline; SEO pages stay self-
//     contained, no external stylesheet)
//   - seoHeader()   → branded <header> with logo, primary nav, support link
//   - seoCtaStrip() → mid-page "Search treatment centers" CTA
//   - seoFooter()   → 4-column footer with SAMHSA/988 disclaimer + legal nav
//
// Callers usually do:
//   ${seoStyles()}                          // inside <head>
//   ${seoHeader()}                          // top of <body>
//   <main class="rl-main"><div class="rl-container">
//     ...page-specific content...
//     ${seoCtaStrip({ blurb })}             // before close of main
//   </div></main>
//   ${seoFooter()}                          // bottom of <body>

// RehabLookup's own support line — help USING the directory. It is not a
// clinical line, not a way to have a facility picked for you, and not a crisis
// line. The header presentation must therefore stay neutral: the directory
// cutover retired the seeker-facing placement product, so the previous label
// (an always-available call-us framing) advertised a service RehabLookup no
// longer operates. Real crisis resources (911, 988, SAMHSA 1-800-662-4357) are
// carried separately in seoFooter()'s disclaimer and must stay distinct.
//
// scripts/check-directory-public-shell.mjs scans this file and enforces both
// halves of that: how the number reads, and what it is offered as.
//
// The constant names mirror src/lib/contactInfo.ts, whose CONCIERGE_* exports
// are renamed in a later cleanup stage (Stage-2 backend code still consumes
// them).
const SUPPORT_PHONE = "+12146396420";
const SUPPORT_PHONE_DISPLAY = "(214) 639-6420";

// NOTE on `.rl-helpline`: that class is a CSS hook only — the copy it styles is
// now neutral platform support (see seoHeader). The name is deliberately NOT
// renamed. This style block is inlined into ~46k already-committed prerendered
// pages, and sync-prerendered-shell.mjs rewrites markup fragments rather than
// styles, so a rename would unstyle the entire committed corpus. The comment
// lives here rather than inside the CSS so it is not shipped to every visitor.
export function seoStyles() {
  return `<style>
    /* Branded layout for prerendered SEO pages — visible to Googlebot and
       to anyone hitting a direct .html URL. Mirrors the SPA brand palette
       (--primary #1B365D, accent green for the CTA) so the page doesn't
       look stripped-down compared to the live app. */
    :root { --rl-primary:#1B365D; --rl-primary-soft:#eef2f7; --rl-cta:#16a34a; --rl-cta-hover:#15803d; --rl-text:#1a2b4a; --rl-muted:#525866; --rl-border:#e5e7eb; }
    *{box-sizing:border-box} html,body{margin:0;padding:0}
    body{font-family:'Inter',-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:var(--rl-text);line-height:1.65;background:#fff}
    a{color:#2563eb;text-decoration:none} a:hover{text-decoration:underline}
    .rl-container{max-width:1120px;margin:0 auto;padding:0 20px}
    .rl-header{background:var(--rl-primary);color:#fff;padding:14px 0;box-shadow:0 2px 8px rgba(0,0,0,.08)}
    .rl-header-row{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap}
    .rl-logo{color:#fff;font-weight:700;font-size:1.25rem;letter-spacing:-.01em}
    .rl-logo:hover{text-decoration:none;opacity:.9}
    .rl-nav{display:flex;align-items:center;gap:18px;flex-wrap:wrap}
    .rl-nav a{color:#dbe2ec;font-size:.95rem;font-weight:500}
    .rl-nav a:hover{color:#fff;text-decoration:none}
    .rl-helpline{display:inline-flex;align-items:center;gap:6px;background:var(--rl-cta);color:#fff;padding:8px 16px;border-radius:6px;font-weight:600;font-size:.9rem}
    .rl-helpline:hover{background:var(--rl-cta-hover);color:#fff;text-decoration:none}
    @media (max-width:560px){ .rl-nav{display:none} .rl-helpline{padding:7px 12px;font-size:.85rem} }
    .rl-main{padding:32px 0 56px}
    h1{font-size:clamp(1.65rem,2.8vw,2.25rem);color:var(--rl-primary);margin:0 0 14px;line-height:1.2}
    h2{font-size:clamp(1.2rem,2vw,1.5rem);color:var(--rl-primary);margin:32px 0 12px}
    h3{font-size:1.1rem;color:var(--rl-primary);margin:24px 0 10px}
    p{color:#333;margin:0 0 14px}
    .breadcrumbs{font-size:.85rem;color:var(--rl-muted);margin-bottom:18px}
    .breadcrumbs ul{list-style:none;padding:0;margin:0;display:flex;flex-wrap:wrap;gap:4px}
    .breadcrumbs li a{color:var(--rl-muted)}
    .rl-cta-strip{background:var(--rl-primary-soft);border:1px solid #d6deeb;border-radius:12px;padding:20px 24px;margin:32px 0 24px;display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap}
    .rl-cta-strip h2{margin:0 0 4px;font-size:1.1rem}
    .rl-cta-strip p{margin:0;color:var(--rl-muted);font-size:.95rem}
    .rl-cta-btn{display:inline-block;background:var(--rl-cta);color:#fff;padding:10px 22px;border-radius:6px;font-weight:600;font-size:.95rem;white-space:nowrap}
    .rl-cta-btn:hover{background:var(--rl-cta-hover);color:#fff;text-decoration:none}
    nav[aria-label="Related pages"] ul{list-style:none;padding:0;margin:8px 0 0;display:flex;flex-wrap:wrap;gap:8px}
    nav[aria-label="Related pages"] li a{display:inline-block;padding:6px 14px;background:#f1f5f9;border-radius:6px;font-size:.875rem;color:var(--rl-primary)}
    nav[aria-label="Related pages"] li a:hover{background:#e2e8f0;text-decoration:none}
    .rl-footer{background:var(--rl-primary);color:#cbd5e1;padding:40px 0 24px;margin-top:48px;font-size:.9rem}
    .rl-footer h3{color:#fff;font-size:.95rem;margin:0 0 12px;letter-spacing:.02em;text-transform:uppercase}
    .rl-footer a{color:#cbd5e1} .rl-footer a:hover{color:#fff}
    .rl-footer-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:32px;margin-bottom:32px}
    .rl-footer-col ul{list-style:none;padding:0;margin:0;line-height:1.9}
    .rl-footer-bottom{border-top:1px solid #2b4970;padding-top:20px;display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap;font-size:.8rem;color:#8aa0bd}
    .rl-disclaimer{max-width:720px;color:#7e93b0;font-size:.78rem;line-height:1.6;margin-top:14px}
  </style>`;
}

export function seoHeader() {
  return `<script>/* SPA safety net: these prerendered pages are SEO shells served to crawlers. The edge middleware routes humans to the React app for clean URLs; this is defense-in-depth for the only bypass left — a human browser loading a shell via a direct ".html" URL. It bounces to the clean URL so the SPA renders. No-op for crawlers (they use clean URLs) and for shells already served at a clean URL. */
(function(){try{var p=location.pathname||"";if(p.length>5&&p.slice(-5)===".html"){location.replace(p.slice(0,-5)+location.search+location.hash);}}catch(e){}})();</script>
  <header class="rl-header">
    <div class="rl-container rl-header-row">
      <a href="/" class="rl-logo" aria-label="RehabLookup Home">RehabLookup</a>
      <nav class="rl-nav" aria-label="Primary">
        <a href="/search-results">Find Treatment</a>
        <a href="/treatment-types">Treatment Types</a>
        <a href="/insurance">Insurance</a>
        <a href="/resources">Resources</a>
        <a href="/compare">Compare</a>
        <a href="/for-providers">For Providers</a>
      </nav>
      <a href="tel:${SUPPORT_PHONE}" class="rl-helpline" aria-label="RehabLookup support — ${SUPPORT_PHONE_DISPLAY}">Support · ${SUPPORT_PHONE_DISPLAY}</a>
    </div>
  </header>`;
}

/**
 * Mid-page CTA strip. Caller can customize the blurb to reference the
 * page's location/treatment type (e.g. "in California" or "in Baldwin County").
 */
export function seoCtaStrip({ blurb = "Filter licensed treatment centers by location, level of care, and insurance accepted." } = {}) {
  return `<div class="rl-cta-strip">
    <div>
      <h2>Search treatment centers</h2>
      <p>Free to browse, no account required. ${blurb}</p>
    </div>
    <a href="/search-results" class="rl-cta-btn">Search Treatment Centers &rarr;</a>
  </div>`;
}

export function seoFooter() {
  return `<footer class="rl-footer">
    <div class="rl-container">
      <div class="rl-footer-grid">
        <div class="rl-footer-col"><h3>Find Treatment</h3><ul>
          <li><a href="/search-results">Search Treatment Centers</a></li>
          <li><a href="/locations">Browse All States</a></li>
          <li><a href="/drug-rehab-near-me">Drug Rehab Near Me</a></li>
          <li><a href="/alcohol-rehab-near-me">Alcohol Rehab Near Me</a></li>
          <li><a href="/detox-near-me">Detox Centers</a></li>
        </ul></div>
        <div class="rl-footer-col"><h3>Insurance</h3><ul>
          <li><a href="/insurance">Insurance Hub</a></li>
          <li><a href="/insurance/aetna-rehab">Aetna</a></li>
          <li><a href="/insurance/bcbs-treatment">Blue Cross Blue Shield</a></li>
          <li><a href="/insurance/cigna-rehab">Cigna</a></li>
          <li><a href="/insurance/medicaid-rehab">Medicaid</a></li>
        </ul></div>
        <div class="rl-footer-col"><h3>Resources</h3><ul>
          <li><a href="/resources">All Articles</a></li>
          <li><a href="/resources/youth-addiction-warning-signs">Signs of Addiction</a></li>
          <li><a href="/resources/insurance-appeal-rehab-denial">Insurance Appeals</a></li>
          <li><a href="/resources/intervention-guide-how-to-plan">Intervention Guide</a></li>
          <li><a href="/compare">Compare Facilities</a></li>
        </ul></div>
        <div class="rl-footer-col"><h3>Company</h3><ul>
          <li><a href="/about">About Us</a></li>
          <li><a href="/contact">Contact</a></li>
          <li><a href="/for-providers">For Providers</a></li>
          <li><a href="/editorial-policy">Editorial Policy</a></li>
          <li><a href="/medical-disclaimer">Medical Disclaimer</a></li>
          <li><a href="/site-index">Site Index</a></li>
        </ul></div>
      </div>
      <p class="rl-disclaimer">RehabLookup is a directory service connecting individuals with addiction treatment facilities. We are not a treatment provider and do not provide medical advice. If you are experiencing a medical emergency, call 911. If you are in crisis, call or text 988 (Suicide &amp; Crisis Lifeline) or call SAMHSA's National Helpline at 1-800-662-4357.</p>
      <div class="rl-footer-bottom">
        <span>&copy; 2026 RehabLookup. All rights reserved.</span>
        <nav aria-label="Legal"><a href="/privacy-policy">Privacy</a> &middot; <a href="/terms-of-service">Terms</a> &middot; <a href="/notice-of-privacy-practices">HIPAA Notice</a></nav>
      </div>
    </div>
  </footer>`;
}
