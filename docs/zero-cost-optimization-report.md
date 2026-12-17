# Zero-Cost Technical Optimization Report: The Newsroom Daily

Branch: `zero-cost-technical-optimization`, based on `origin/main` at 001d170.
Date of work and measurements: 17 December 2026. Nothing was deployed to
production. No paid service was used or is required. Design, branding,
published articles, categories, tools, admin panel and Supabase records are
unchanged.

## 1. Executive summary

The site was a client-only React app: the initial HTML for every URL was an
empty shell with one shared title, and every unknown URL returned HTTP 200.
This branch adds build-time prerendering so each public page ships as real
HTML with its own title, description, canonical, social tags, structured
data and full text, while React still takes over in the browser exactly as
before. Unknown URLs now fall through to a genuine 404 page. Security and
cache headers, lazy-loaded tool pages, image loading attributes, accurate
sitemap dates, a scheduled rebuild workflow and Supabase hardening
documentation complete the change set, in five small commits.

## 2. Confirmed original problems (verified live, 17 December 2026)

- Article initial HTML was an empty app root; every page shared the same
  title and meta description, so crawlers and social scrapers saw no
  article content or per-page metadata without executing JavaScript.
- Unknown URLs returned HTTP 200 (soft 404) because of the catch-all
  rewrite to `/index.html` in `vercel.json`.
- www redirected to the apex domain with 308, and trailing slashes
  redirected with 308. Both were already correct and are preserved.
- Sitemap listed 88 URLs and robots.txt and ads.txt were live, but every
  main page claimed a lastmod of the build day, which is not accurate.
- Article JSON-LD declared the author as a Person named "The Newsroom
  Daily", which is the wrong schema type for an institutional author.
- Main JavaScript bundle in a production build (with Supabase env vars,
  matching the live bundle hash) was 594,703 bytes uncompressed, about
  169.9 KB gzip. Tools, Image Compressor and Student Loan Calculator were
  bundled into it; only Admin was lazy-loaded.
- No security headers were configured. robots.txt disallowed /admin, which
  also prevents crawlers from ever seeing a noindex directive there.
- 75 published articles were readable through the public Supabase key at
  audit time: everyday-guides 39, money-finance 16, tech-how-to 8,
  career-work 6, gaming 6. All 75 have cover images, 50 hosted on Supabase
  Storage and 25 on Pexels. No article had a corrected_at date set.

## 3. Implemented solutions

### Prerendering (scripts/prerender.mjs, wired into npm run build)

After `vite build`, the script reads the built `dist/index.html` as a
template, keeping the exact hashed asset tags, and writes static HTML for
92 pages in the verified production-style build: homepage, all 75 articles
at `/<category>/<id>` with full text as semantic h1/h2/h3/p and lists where
the stored format is a list, 5 category pages, /about, /contact, /privacy
(text mirrored exactly from the React pages), /tools plus the 3 tool pages,
noindex shells for /search, /saved and /admin, and `dist/404.html`.

Every indexable page has a unique title, meta description, canonical URL,
Open Graph and Twitter Card tags, Organization and WebSite JSON-LD.
Articles add Article JSON-LD with an Organization author, publication and
modification dates, cover image and publisher, plus BreadcrumbList.
Category pages add CollectionPage with an item list. Tool pages add
WebApplication. Content is injected inside `#root`, the same content
readers see, so there is no cloaking and React replaces it on load.

Article data is fetched from Supabase REST with an explicit column list,
published or due-scheduled and never soft-deleted only. If the env vars are
missing (Vercel preview builds) or Supabase is unreachable, the build falls
back to the 3 seed articles with a loud warning and never fails on network
problems. Cover images carry alt text, width and height, and
`fetchpriority="high"` on article and homepage hero images. Pexels covers
get a 480/768/1200 srcset using Pexels URL parameters at no cost.

### Routing, headers and caching (vercel.json, robots.txt)

The catch-all rewrite is removed. Prerendered files serve public routes,
unknown paths get `dist/404.html` with a genuine 404 status, and only
/search, /saved, /admin and the legacy /article/:slug route rewrite to app
shells. The www redirect and `trailingSlash: false` are unchanged.

Headers on all paths: Strict-Transport-Security (2 years, includeSubDomains,
no preload), X-Content-Type-Options nosniff, Referrer-Policy
strict-origin-when-cross-origin, Permissions-Policy denying camera,
microphone, geolocation, payment and usb, X-Frame-Options DENY, and a
Content-Security-Policy. The CSP allows Supabase REST and realtime
(`https://*.supabase.co`, `wss://*.supabase.co`), Google Fonts, https images
and blob/data images for the image compressor. `script-src` and `style-src`
keep `'unsafe-inline'` because index.html has an inline theme script and
style, and React uses inline style attributes; removing it would require
hashes or nonces and is listed as a future tightening. Future advertising
(AdSense) will need CSP additions before it can load.

Caching: hashed `/assets/*` files are immutable for one year. HTML pages,
sitemap.xml, robots.txt and ads.txt must revalidate. /admin is `no-store`,
so the authenticated shell is never cached publicly.

robots.txt no longer disallows /admin. Crawlers may fetch /admin, /search
and /saved and will see the `noindex, nofollow` meta in those shells, which
is the reliable way to keep them out of the index. The sitemap line stays.
ads.txt is untouched.

### Performance (src/App.tsx, reader components, src/lib/supabase.ts)

Tools, Image Compressor and Student Loan Calculator now load with
React.lazy like Admin. Hero and article cover images use
`fetchPriority="high"` with width and height; card, feature and thumbnail
images stay lazy with dimensions and async decoding, so layout shift from
images is reduced without any design change. `fetchPublishedArticles` is
capped at 200 rows and single-article reads select explicit columns instead
of `select('*')`. The Article JSON-LD author fix is also applied in the
React `useSeo` hook so hydrated pages match the prerendered markup.

### Sitemap (scripts/generate-sitemap.mjs)

Article lastmod is `corrected_at` when set, otherwise the publish date. The
homepage uses the newest article date, each category page the newest date
in that category, and static pages omit lastmod instead of claiming they
changed today. Only published, non-deleted canonical URLs are listed, as
before. Verified build: 88 sitemap URLs, 81 with an accurate lastmod, 7
static pages without one.

### Rebuild workflow (.github/workflows/rebuild-site.yml)

Prerendered pages refresh only on rebuild. The workflow calls a Vercel
deploy hook every 6 hours and on manual dispatch, and no-ops with a clear
log message until the owner adds the `VERCEL_DEPLOY_HOOK_URL` secret. Four
rebuilds a day is far inside the Hobby limit of 100 deployments a day.
Scheduled articles appear in static HTML within 6 hours of their publish
time, and the hook can be called once at the end of a daily publishing
batch instead of once per article.

### Supabase and security documentation (docs/supabase-hardening.sql)

Owner-reviewed SQL, not executed: read-only audit queries for RLS status,
policies, SECURITY DEFINER functions, storage buckets and table sizes;
idempotent indexes for the public read patterns (status plus published_at,
category plus published_at, slug, live articles partial index); and the
target policy shape if the audit shows drafts are readable with the public
key. RLS itself could not be verified from outside the project and is not
claimed as verified.

### Accessibility (src/index.css)

A visible `:focus-visible` outline and `prefers-reduced-motion` support
were missing and are added. No visual change for mouse or touch users, and
no design change anywhere else.

## 4. Modified files

- `scripts/prerender.mjs` (new), `scripts/verify-prerender.mjs` (new),
  `package.json` (build runs prerender, verify script added)
- `vercel.json`, `public/robots.txt`
- `src/App.tsx`, `src/lib/reader.tsx`, `src/lib/reader-features.tsx`,
  `src/lib/supabase.ts`, `src/index.css`
- `scripts/generate-sitemap.mjs`
- `.github/workflows/rebuild-site.yml` (new),
  `docs/supabase-hardening.sql` (new), this report

## 5. Before-and-after measurements

Production-style local build with Supabase env vars, same machine and
dependencies, 17 December 2026:

| Item | Before (origin/main) | After (this branch) |
| --- | --- | --- |
| Main JS bundle, uncompressed | 594,703 bytes | 572,272 bytes |
| Main JS bundle, gzip | about 169.9 KB | about 164.2 KB |
| Admin chunk (lazy) | 29,878 bytes | 29,878 bytes |
| Tools chunks | inside main bundle | 3,224 + 9,505 + 10,852 bytes, loaded on demand |
| CSS | 36,168 bytes | 36,420 bytes |
| Article initial HTML | empty shell, shared title | full text, unique title/meta/canonical |
| Unknown URL status | HTTP 200 | genuine 404 (to confirm on preview) |
| Prerendered HTML pages | 1 shell | 92 pages, about 1.53 MB total |

The main bundle shrank by 22,431 bytes (3.8 percent) because the three tool
pages moved out. It is still large, mostly React, the router and the
Supabase client; prerendering means article text and metadata no longer
depend on that bundle executing. Lighthouse was not run: it is not
installed in this environment and installing it was out of scope, so no
Lighthouse, LCP, INP or CLS scores are claimed. Measure on the preview
deployment before merging.

## 6. SEO verification results

`npm run verify:prerender` checks the built output without executing
JavaScript. Production-style build: 1,358 checks, 75 article pages, 88
sitemap URLs, 0 failures. It asserts homepage h1, canonical, Open Graph,
Organization and WebSite JSON-LD and crawlable article links; every sitemap
URL has a prerendered file; every article has a unique title, correct
canonical, Twitter card, Article JSON-LD with Organization author (never
Person), BreadcrumbList, h1, cover fetchpriority and real body text;
category, static and tool pages exist with canonicals and the right schema
types; /search, /saved, /admin and 404.html are noindex; robots.txt keeps
the sitemap line; ads.txt keeps its publisher line; and no service-role key
pattern appears anywhere in dist. The seed-fallback build (no env vars, as
on Vercel preview) also passes: 206 checks, 3 seed articles, 0 failures.
`npm run lint` reports 0 errors and 27 pre-existing warnings in untouched
code. TypeScript compiles as part of the build.

Not yet verified, because it needs a real deployment: that Vercel serves
each directory index at its extensionless route, returns HTTP 404 for
unknown paths, and applies the header rules as written. Check these on the
preview deployment (section 12) before merging.

## 7. Security improvements

Security headers and CSP as described in section 3. The public Supabase key
in the live bundle is a publishable key, not a secret key, and no
service-role material was found in the bundle or in dist. Prerendering uses
only that public key at build time and never commits it. Draft and deleted
articles are excluded from prerendering and the sitemap by the same
published rule the site already used. Remaining security work needs owner
access: the RLS audit in `docs/supabase-hardening.sql`, especially whether
anon can read drafts, and whether the SECURITY DEFINER list and review
functions check for the admin caller. Rate limiting and newsletter abuse
protection cannot be added at zero cost on this stack beyond what Supabase
and Vercel provide by default; the newsletter and correction forms already
write through insert-only style flows, subject to the RLS audit.

## 8. Free-plan resource usage

Checked against current plan documentation summaries in December 2026:

- Vercel Hobby: 100 GB fast data transfer and 1 million CDN requests a
  month, 100 deployments a day, 1 concurrent build. This site is static
  files plus a 2.2 MB dist; the rebuild workflow adds 4 deployments a day.
  Well inside limits. Important: Hobby terms restrict it to personal,
  non-commercial use, and Vercel has historically counted advertising such
  as AdSense as commercial. See owner actions.
- Supabase Free: 500 MB database, 1 GB file storage, 5 GB egress plus 5 GB
  cached egress, 50,000 monthly active users, no automatic backups, and
  projects pause after about a week of low activity. Prerendering reduces
  per-reader database reads for article text and metadata, but the React
  app still queries Supabase after load, and 50 cover images are served
  from Supabase Storage, which counts toward egress. Actual usage must be
  read in the Supabase dashboard; it was not accessible here.
- GitHub Free: the workflow is a few seconds of Actions time, 4 times a
  day, negligible against the free allowance.
- Cloudflare Free: unchanged. If the domain is proxied through Cloudflare,
  make sure its cache rules do not override the HTML must-revalidate and
  /admin no-store headers.

## 9. Configuration steps requiring owner action

1. Preview check, then merge approval. Nothing here deploys itself.
2. Create the Vercel deploy hook (project Settings, Git, Deploy Hooks,
   main branch) and add it as the GitHub Actions secret
   `VERCEL_DEPLOY_HOOK_URL`. Optionally call the hook once after each daily
   publishing batch. Never commit the hook URL.
3. Run the read-only audit in `docs/supabase-hardening.sql` section 1 and
   share the result before anyone changes policies. Then decide on the
   section 2 indexes.
4. Editorial trust pages: About, Contact and Privacy exist and are
   preserved. Editorial Policy, Corrections Policy, Advertising Disclosure,
   Terms of Use and author profile pages do not exist. Their text needs
   owner-approved wording; nothing was invented or placeholder-published.
5. Monetization and hosting terms: do not enable AdSense on Vercel Hobby
   without resolving the non-commercial restriction. Zero-cost alternative
   to evaluate before monetizing: Cloudflare Pages Free, which permits
   commercial use; migration needs owner approval and is not done here. No
   AdSense approval is guaranteed by any of this work.
6. Preview env vars: Vercel preview builds have no Supabase env vars, so
   previews prerender only the 3 seed articles. Either accept that for
   layout checks, or add the same two public env vars to the Preview
   environment in Vercel. They are public values, but the choice is the
   owner's.
7. After merging and the first production deploy, resubmit the sitemap in
   Google Search Console and watch indexing of article URLs.

## 10. Remaining limitations and unresolved issues

- New, edited or deleted articles appear in static HTML only after a
  rebuild (every 6 hours, manual dispatch, or a hook call after publishing
  batches). Between rebuilds the React app still shows live Supabase
  content to readers; only the crawler-facing static copy lags.
- The legacy /article/:slug route still serves the app shell, whose static
  content is the homepage. Its canonical is set by React after load.
  Generating per-slug static pages was out of the agreed scope.
- Image variants: Pexels covers get srcset. The 50 Supabase Storage covers
  do not, because Supabase image transformations are a paid add-on and no
  paid service may be used. Originals are preserved and still served;
  cards may download a larger image than they display. A future zero-cost
  option is generating resized copies at upload time in the admin flow.
- The main JS bundle is still about 572 KB uncompressed. Further splitting
  (for example the mortgage calculator inside App.tsx, reader features)
  is possible but touches more code and was kept out of this change.
- CSP keeps `'unsafe-inline'` for script and style, for the reasons in
  section 3. AdSense or analytics would need CSP additions.
- Homepage title: the prerendered title keeps the existing shell wording
  ("The Newsroom Daily | Gaming, Tech, Money, Career and Everyday
  Guides"), while React sets "Home | The Newsroom Daily" after load. One
  of the two should be chosen by the owner for consistency.
- No Lighthouse scores, no RLS verification, no Supabase usage figures:
  each needs tools or access not available in this environment, and none
  is fabricated here.
- Duplicate homepage article sections and related-article relevance were
  left as designed; only crawlable links and excerpts were added to the
  static copy.

## 11. Rollback instructions

Everything is on one branch and nothing has deployed. Before merging,
rollback is simply not merging, or deleting the branch. After merging, the
fastest rollback is Vercel's instant rollback to the previous production
deployment, which restores the old shell, catch-all rewrite and headers in
one step. A code rollback is `git revert` of the merge commit (or of the
five commits in reverse order) followed by a normal deploy; the sitemap
script, robots.txt and vercel.json revert with it. No database change was
made, so there is nothing to roll back in Supabase. If the deploy hook
secret was created, deleting the GitHub secret stops scheduled rebuilds.

## 12. Deployment readiness checklist

- [ ] Open the preview deployment and confirm: homepage, one article, one
      category, /tools and each tool, /about, /contact, /privacy return
      200 with content in the initial HTML (view source).
- [ ] Confirm an unknown URL such as /this-page-does-not-exist returns
      HTTP 404, and /search, /saved, /admin show the app with noindex.
- [ ] Confirm response headers: CSP present, /assets file immutable,
      HTML must-revalidate, /admin no-store, www still 308s to apex.
- [ ] Click through the preview: dark mode, search, saved articles, admin
      sign-in, newsletter form, bookmarks, image compressor with a real
      file, both calculators. Watch the browser console for CSP blocks.
- [ ] Run Lighthouse on the preview homepage and one article; record real
      scores before deciding on further performance work.
- [ ] Owner approves the merge to main. Production deploy happens only
      then, through the normal Vercel Git integration.
- [ ] After production deploy: spot-check one article URL view-source,
      unknown URL 404, sitemap.xml, robots.txt, ads.txt; resubmit sitemap
      in Search Console.
- [ ] Add the deploy hook secret and run the workflow once manually to
      prove rebuilds work.

## Task classification (the 12 master tasks)

| # | Task | Classification |
| --- | --- | --- |
| 1 | Technical SEO and rendering | Implemented but not fully verified (needs preview check) |
| 2 | Indexing and crawling | Implemented but not fully verified (404 and headers need preview) |
| 3 | Image optimization | Implemented but not fully verified (Supabase cover variants blocked by paid transforms) |
| 4 | Performance optimization | Implemented but not fully verified (bundle measured, Lighthouse not run) |
| 5 | Supabase free plan optimization | Implemented but not fully verified (indexes and usage need owner access) |
| 6 | Security | Implemented but not fully verified (RLS audit requires owner action) |
| 7 | Structured data | Completed and verified in built HTML |
| 8 | Article and content architecture | Implemented but not fully verified (template preserved, static TOC and related links added) |
| 9 | Editorial trust and AdSense readiness | Requires owner action (policy page text, Hobby commercial-use decision) |
| 10 | Accessibility and responsive design | Implemented but not fully verified (focus and reduced motion added, design untouched) |
| 11 | Automated verification | Completed and verified for prerender output (1,358 checks); browser and Lighthouse tests not run |
| 12 | Deployment safety | Completed and verified (separate branch, small commits, no production deploy) |

Zero additional infrastructure cost: confirmed. Every change runs on the
existing React, Vite, Supabase Free, GitHub Free, Cloudflare Free and
Vercel Hobby setup.
