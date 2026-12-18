# Cloudflare Pages Migration Report

Prepared: 2026-12-18, branch `cloudflare-pages-migration` from main `0e5b432`
(PR #25 merged). Status: preparation complete locally. Production still runs
on Vercel. Nothing in this branch is merged, no DNS has been changed, and
the Vercel project and `vercel.json` are untouched for rollback.

Recommendation: **NO-GO for production cutover until staging is tested.**
GO for creating the Cloudflare Pages staging project and running the
verification steps in section 9. The code side is ready; every remaining
item needs the Cloudflare dashboard or the owner.

## 1. Pre-migration audit

Architecture: React + Vite + TypeScript + Tailwind single page app.
Build command `npm run build` runs, in order: sitemap generation
(`scripts/generate-sitemap.mjs`), `tsc -b`, `vite build`, then
`scripts/prerender.mjs`, which fetches published articles from Supabase
REST and writes a real HTML file per route into `dist` (homepage, every
article, categories, tools, policy pages, noindex shells for search,
saved and admin, plus `404.html`). Output is fully static. There are no
serverless functions, no API routes, and no middleware in the repo.
All dynamic behavior is client side against Supabase (database, auth,
storage) using the public anon/publishable key.

Environment variables (build time, public values only):
`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`. Without them the build
falls back to 3 seed articles, which is what Vercel previews do today.
Cloudflare Pages must have both variables set for Production and Preview
so staging prerenders the real article library. No service-role key is
used anywhere in the frontend or build.

Current live baseline re-verified during preparation: 77 published
articles (2 more than the 75 in the brief), sitemap 93 URLs after this
branch adds 3 policy pages (88 before, plus new articles), ads.txt with
publisher `pub-3524711652393508`, genuine 404, www 308 to apex, search
noindex, security headers with AdSense-compatible CSP.

## 2. Vercel-specific dependencies and Cloudflare equivalents

| Vercel piece | Cloudflare equivalent | State |
| --- | --- | --- |
| `vercel.json` security and cache headers | `public/_headers` mirroring every rule | Done on branch |
| Rewrites for /search /saved /admin | Not needed, prerendered directory index files serve directly | Verify on staging |
| Rewrite `/article/:slug` to shell | `public/_redirects` rule `/article/* /index.html 200` | Done on branch |
| Genuine 404 from `404.html` | Pages serves top-level `404.html` for unmatched paths and disables SPA fallback | Done, verify status on staging |
| `trailingSlash: false` | `_redirects` 308 rules from slash to no-slash for known routes | Done, staging must confirm no redirect loop with directory-index handling |
| www to apex 308 host redirect | `_redirects` cannot match by host. Use a Cloudflare Redirect Rule on the zone, or attach only the apex domain to Pages and redirect www at the edge | Dashboard step, section 9 |
| Deploy hook rebuild | Pages deploy hook, wired into the same GitHub workflow as a second secret | Done on branch, hook creation pending |
| Preview deployment noindex | Pages preview deployments carry `X-Robots-Tag: noindex` by default; the production `*.pages.dev` alias does not, so do not share or index the alias before cutover | Note for staging |
| Env vars in Vercel dashboard | Same two variables in Pages project settings, Production and Preview | Dashboard step |
| Vercel Analytics or Speed Insights | Not present in code, nothing to replace | Confirmed by code search |

Official references: Pages limits
https://developers.cloudflare.com/pages/platform/limits and serving
behavior https://developers.cloudflare.com/pages/configuration/serving-pages

## 3. Free-tier fit

Cloudflare Pages Free, per official limits documentation checked
2026-12-18: 500 builds per month, 1 concurrent build, 20 minute build
timeout, 20,000 files per site, 25 MiB maximum single file, unlimited
static requests and bandwidth, 100 custom domains per project.

This site: local production-style build output is 112 files, 2.9 MB
total, largest JS chunk about 580 KB. Build takes seconds locally, far
under the timeout. Rebuild schedule every 6 hours is about 120 builds a
month, plus one manual run per daily publishing batch is about 150 a
month, well inside 500. No Pages Functions are used, so no Workers
request limits apply. Supabase stays on its existing free plan,
unchanged. Total added cost: $0. No paid add-on is required or enabled
by anything in this branch. Owner must still confirm in the dashboard
that the account and project show the Free plan and no billing method is
required.

## 4. Policy pages and privacy

Integrated on this branch only, from one shared content file
(`src/data/policy-pages.json`) used by both React and the prerender
script: About, Contact, Privacy (improved), plus new Editorial Policy,
Corrections Policy, and Advertising Policy routes, footer links, and
sitemap entries. All pages speak as The Newsroom Daily publication. No
personal name, photo, job, location, personal email or phone, address,
staff identity, or credential appears anywhere. The personal email that
was previously on Contact and Privacy, in the prerender mirror, and
hardcoded in the admin password reset has been removed. Admin reset now
sends to the email typed in the login form. Contact works through the
on-article correction form and the publication Facebook Page. A
publication email address is pending owner approval and is deliberately
not printed on any page.

Privacy Policy accuracy, checked against code: local storage holds
bookmarks, theme, font size, helpful-vote state, and a cached article
list. Newsletter email, feedback votes, and correction reports go to
Supabase. Fonts load from Google Fonts. No analytics script exists in
the code and the policy says so. Advertising is not active; the policy
and Advertising Policy disclose that Google AdSense may serve ads in
future, with cookie and ad-personalization disclosures.

Cookie consent decision: no banner added now. There are no advertising
or analytics scripts to gate, so a banner would add friction and store
consent state for nothing. The Privacy Policy commits to offering a
consent choice where required if advertising is enabled. Enable consent
in the same change that first loads any ad or analytics script, never
after.

## 5. Image licensing

See `docs/image-licensing-inventory.md`. Of 77 published covers, 25 are
Pexels stock URLs and 52 are uploads in the publication Supabase Storage
bucket whose original source cannot be determined from the URL. Those
52 need owner provenance records (original, licensed, or AI generated
with commercial rights) before AdSense review. No license has been
fabricated in the inventory.

## 6. Security and Supabase

Security headers and the AdSense-compatible CSP are replicated in
`public/_headers`, including immutable caching for hashed `/assets/*`,
must-revalidate for HTML, sitemap, robots and ads.txt, and `no-store`
for `/admin`. Header behavior cannot be tested locally; it must be
checked with curl against the staging URL.

Supabase is untouched: no schema, data, or policy change in this branch.
A read-only RLS audit script already exists at
`docs/supabase-hardening.sql` from PR #25. It has not been executed.
Owner action: run its audit section, review results, and approve before
any policy-changing SQL. Known item to verify there: public read access
must expose published articles only, and newsletter, feedback, and
correction tables must not be publicly readable.

## 7. Local verification (2026-12-18)

Production-style build with Supabase env vars: 97 HTML pages written,
77 articles prerendered. `scripts/verify-prerender.mjs`: 1,402 checks,
0 failures. Sitemap 93 URLs, every sitemap URL has a prerendered file
(article-by-article existence check, 0 missing). `dist` contains
`_headers`, `_redirects`, and `404.html`. All 6 policy pages prerender
with unique title and canonical. Grep of `dist`, `src`, and `scripts`
finds no personal email or personal name. Bundle: main JS 579,936 bytes
(gzip about 167 KB), Admin chunk 30,088, tools chunks on demand.
Local static serving of `dist` with a 404.html handler: homepage 200,
policy page 200, search 200, sitemap 200, ads.txt 200, unknown URL 404.
Directory URLs without trailing slash return 301 in the local Python
server; that is a local server artifact, Pages behavior must be
confirmed on staging. `_headers` and `_redirects` effects, www redirect,
admin auth, image upload, and rebuild hook are NOT TESTED until staging
exists.

Performance comparison Vercel vs Cloudflare: NOT TESTED, no staging URL
yet. Do not cut over without measuring both with the same tool
(Lighthouse mobile, homepage and one article) and recording LCP, CLS,
INP proxy, TTFB, and total JS.

## 8. DNS backup and rollback

Current known production DNS (Cloudflare zone, DNS-only records):
nameservers `rayne.ns.cloudflare.com` and `vicente.ns.cloudflare.com`;
A record `@` to `216.198.79.1` (Vercel); CNAME `www` to the Vercel DNS
target recorded in site notes. Before cutover, export the full zone
from the Cloudflare dashboard (DNS, Records, Export) and store it with
this report. Preserve any email and verification records exactly; this
preparation did not inspect or change them.

Cutover, only after explicit owner approval: attach apex and www custom
domains to the Pages project, let Cloudflare create the Pages DNS
records, add the www to apex Redirect Rule, verify HTTPS, then re-run
the full checklist against production URLs.

Rollback: point apex and www DNS back to the backed-up Vercel records
(A `@` to `216.198.79.1`, CNAME `www` to the Vercel target), remove or
disable the Redirect Rule if it interferes, and confirm the Vercel
deployment serves production again. The Vercel project, `vercel.json`,
and the Vercel deploy hook secret stay in place through stabilization,
so rollback is a DNS change only. Rollback is documented here but NOT
TESTED; test it by rehearsing record values, not by flipping production.

## 9. Remaining staging steps (owner or dashboard)

1. Create Cloudflare Pages Free project from this repository, production
   branch `cloudflare-pages-migration` for staging. Build command
   `npm run build`, output `dist`, root `/`. Confirm Free plan, no
   billing.
2. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` for Production
   and Preview. Rebuild and confirm the log prerenders 77 or more
   articles, not 3 seed articles.
3. On the `*.pages.dev` staging URL verify: homepage, category, article
   full text in initial HTML, canonical and meta, JSON-LD, unknown URL
   returns HTTP 404, trailing-slash rules do not loop, `/article/<slug>`
   legacy route works, search noindex header or meta, sitemap, robots,
   ads.txt, security headers and CSP via curl, admin sign in, article
   publish/edit/delete test, image upload and rendering.
4. Create the Pages deploy hook, add `CLOUDFLARE_DEPLOY_HOOK_URL` as a
   GitHub Actions secret, run the workflow manually, confirm a rebuild.
5. Lighthouse comparison against Vercel production, same conditions.
6. Export DNS backup. Prepare www Redirect Rule but do not enable it
   against production until cutover approval.
7. Report results, then request explicit approval for merge and DNS
   cutover. Merge to main only after staging passes, so Vercel
   production also gains the policy pages and personal-email removal at
   the same time; until then production still shows the old Contact and
   Privacy text.

## 10. Verification checklist

| Item | Status |
| --- | --- |
| Cloudflare Free Plan confirmed | NOT TESTED, dashboard step |
| No paid services enabled | PASS for this branch, confirm in dashboard |
| Existing Vercel production remains operational | PASS, untouched |
| All 75 existing articles verified | PASS locally, 77 prerendered, staging NOT TESTED |
| Newly published articles verified | NOT TESTED, needs staging rebuild |
| Homepage working | PASS locally, staging NOT TESTED |
| Category pages working | PASS locally, staging NOT TESTED |
| Search working | PASS locally, staging NOT TESTED |
| Admin dashboard working | NOT TESTED on Cloudflare |
| Authentication working | NOT TESTED on Cloudflare |
| Supabase integration working | PASS at build time, runtime NOT TESTED on staging |
| Image uploads and rendering working | Rendering PASS locally, upload NOT TESTED |
| Automatic article rebuild working | NOT TESTED, hook not created |
| Prerendered HTML verified | PASS locally, 1,402 checks |
| Canonical URLs preserved | PASS locally |
| SEO metadata preserved | PASS locally |
| Structured data preserved | PASS locally |
| HTTP 404 behavior verified | PASS locally, Pages status NOT TESTED |
| WWW-to-apex redirects verified | NOT TESTED, needs Redirect Rule |
| Search page noindex preserved | PASS locally |
| Sitemap verified | PASS locally, 93 URLs |
| robots.txt verified | PASS locally |
| ads.txt verified | PASS locally, publisher ID preserved |
| Security headers verified | NOT TESTED, `_headers` needs staging curl |
| CSP verified | NOT TESTED on staging, AdSense domains included |
| AdSense compatibility checked | PASS in config, ads not activated |
| Policy pages prepared | PASS on branch |
| Personal privacy verified | PASS, grep clean in dist, src, scripts |
| Mobile responsiveness verified | NOT TESTED on staging, design unchanged |
| Desktop responsiveness verified | NOT TESTED on staging, design unchanged |
| Performance comparison completed | NOT TESTED, no staging URL |
| DNS backup prepared | PARTIAL, known records documented, zone export pending |
| Rollback procedure tested | NOT TESTED, documented only |
| No critical regressions identified | PASS locally, staging pending |

## 11. Known limitations

- Trailing-slash behavior on Pages directory indexes is the main
  unknown; if staging shows loops or slash canonicals, adjust
  `_redirects` or prerender output before cutover.
- The production `*.pages.dev` alias is indexable by default; keep it
  unshared, or add a host-based noindex rule in the dashboard.
- 52 cover images have undocumented provenance.
- RLS audit not yet run by owner.
- Publication contact email pending owner approval.
- Cookie consent intentionally not added until ads or analytics exist.

## Staging test results (2026-12-18)

Staging: https://thenewsroomdaily-staging.pages.dev (Cloudflare Pages Free, $0/month confirmed, production branch cloudflare-pages-migration, env vars in Production and Preview, deploy hook "staging-manual" created, URL kept private). DNS and custom domains untouched; production remains on Vercel.

Build: 97 HTML pages, 77 articles from Supabase, sitemap 93 URLs.

Issues found and fixed on the branch during staging:
1. wrangler.toml overrode dashboard env vars, build fell back to 3 seed articles. File removed; dashboard vars now apply.
2. Directory-index prerender looped with trailing-slash rules on Pages (308 both ways). Prerender now writes flat .html files; extensionless URLs serve 200, trailing slash 308s once to canonical.
3. Legacy /article/:slug rewrite to /index.html returned 404 on Pages; rewriting to / returns the app shell 200.

Verified on staging: homepage, categories, all 93 sitemap URLs 200, article full HTML with unique title, canonical to thenewsroomdaily.com, OG/Twitter, 4 JSON-LD blocks, genuine 404, search noindex, policy pages (About, Contact, Privacy, Editorial, Corrections, Advertising) 200, tools pages 200, admin shell 200 with Cache-Control no-store, security headers and AdSense CSP live, sitemap/robots/ads.txt correct, privacy grep clean across key pages and JS bundle (no personal name, email, phone, employer), legacy slug route 200. Sample response times for one article: staging 420-519 ms vs production 355-1290 ms (small sample, not a benchmark).

Not tested: admin publish/edit/delete/image upload (shared production Supabase, no test writes without owner approval), Lighthouse/Core Web Vitals, mobile visual check, automatic rebuild hook end-to-end (hook exists, GitHub secret not yet added), www-to-apex Redirect Rule (dashboard step at cutover), full DNS zone export.

Recommendation: GO for production cutover once owner approves, after DNS zone export and www redirect rule setup. Until then NO-GO: do not merge PR #26 or change DNS without final approval. Rollback: restore Vercel DNS records; Vercel project kept operational.
