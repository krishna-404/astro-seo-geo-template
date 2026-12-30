# CHECKLIST — every architectural decision already baked into this template

Every decision this template makes for you, obvious or not, each with its
reason. If a setting is not on this list, it was not decided — treat it as an
open question, decide it, and add it here. **A setting nobody wrote down is
indistinguishable from a setting nobody made.**

**Six documents, six jobs.** `README.md` — the quickstart, and the glossary of
this repo's terms. `SETUP.md` — the ordered walkthrough a NEW site starts
with: every per-site value, in dependency order, before any content work.
`AGENTS.md` — the standing rules for anyone, human or agent, editing the repo.
`CHECKLIST.md` — every architectural decision already made, with its reason.
`PLAYBOOK.md` — the order of work, the operating knowledge and the traps.
`marketing/` — the operating layer the content engine runs on;
`marketing/README.md` indexes it. **Update the document that owns a rule in the
same commit as the change** — a setting nobody wrote down is indistinguishable
from a setting nobody made.

Legend: ✅ decided & implemented here · 🔧 decided, needs your per-site value ·
⬜ deliberately NOT decided (per-site choice, notes given).

---

## 1. Rendering & framework

- ✅ **Astro, `output: 'static'`.** No server runtime anywhere. Everything
  dynamic is build-time, edge (one small worker), or a third party behind a
  proxy. This is what makes the site cheap, fast, and hard to break at 3am.
- ✅ **Content is files in git (MDX content collections), not a CMS.** Zod
  schemas make content rules enforceable rather than aspirational; an agent or
  colleague writes a file and opens a PR — review, diff, rollback for free.
- ✅ **Four collections, two informational and two commercial** (27 Sep 2026),
  declared in `src/data/collections.json` and schema'd in
  `src/content.config.ts`:
  - `blog` → `/blog/<slug>` and `glossary` → `/glossary/<slug>`, as before.
  - `solutions` → `/solutions/<slug>`: MONEY PAGES. `primaryKeyword` is
    REQUIRED here rather than optional, so every money page claims exactly one
    query and `npm run insights` can hold it to that one
    (`intent.json → claimFrom` names both commercial collections). The six
    things a buyer needs each render from a schema field — `offering`,
    `outcomes`, `process`, `pricing`, optional `compare`, one `cta` — so a page
    cannot ship without its price or its process. `offers` appears in the
    JSON-LD only when the price is `published` AND shown on the page.
  - `comparison` → `/vs/<slug>`: the one page class that generates a letter
    when it is wrong, so honesty is STRUCTURAL. Every row carries the URL it
    was read from and the date it was read, and renders that date beside the
    cell (a table with one date at the top claims every cell was read that day,
    and none ever was); at least three rows; at least two `bestFor` entries, so
    the page names a case where the rival wins; a written `verdict`.
    `check-source-rules` fails a row read more than 90 days ago.
  - **Both ship EMPTY, on purpose.** A money page and a /vs page are claims
    about this company and its named rivals; a template that shipped examples
    would ship fabrications (AGENTS rule 1). The route files ship with them, so
    `getStaticPaths` over an empty collection simply builds nothing, and
    `smoke-worker` asserts that `/solutions/<missing>` and `/vs/<missing>`
    answer the styled 404 rather than a worker error.
  - **Neither has an index page**, deliberately: they are linked from the nav,
    the homepage and the About page's services section, each on the anchor a
    searcher types. An index of links that exist elsewhere is thin by
    construction, and `check-invariants` would then require an ItemList on it.
- ✅ **`trailingSlash: 'never'` + `build.format: 'file'`** → URLs like
  `/about`, files like `about.html`. Must stay in agreement with
  `wrangler.jsonc → html_handling: "drop-trailing-slash"`. Changing one
  without the other breaks every route. (Migrating a site that needs
  `/about/` URLs? Change both, together.)
- ✅ **`inlineStylesheets: 'always'`.** No render-blocking stylesheet request;
  costs ~5kB gzipped per page, buys a full round trip. Revisit past ~15kB
  gzipped of CSS or if analytics show deep multi-page sessions.
- ✅ **Markdown tables auto-wrapped in `.table-scroll`** by a rehype plugin in
  `astro.config.mjs` — a bare table scrolls the whole page sideways on a
  phone. The wrapper is a keyboard-scrollable labelled region (`tabindex="0"
  role="region" aria-label`) — a scroll box only a pointer can move locks
  keyboard users out (WCAG 2.1.1). Hand-authored wrappers in `.astro` files
  carry the same trio with a SPECIFIC label. CI enforces both on built HTML.
- ✅ **TypeScript strict + `noUncheckedIndexedAccess` + unused-checks**
  (`tsconfig.json`). `zod` imported directly, not via `astro:content`
  (deprecated re-export).
- ✅ **Almost no client JavaScript.** The only scripts any page may ship:
  (a) the contact form's additive attribution snippet, (b) `LiveData.astro`'s
  silent sheet refresh, (c) `HoldScroll.astro` on the homepage, which waits for
  the animation on screen — all `is:inline`, all try/catch'd so failure leaves
  a working page — plus the analytics tag itself. Everything else is HTML/CSS.
- ✅ **`/search` is the one page-level JS exception** (documented, bounded):
  Pagefind static search on a single opt-in route. Zero bytes load until the
  visitor interacts with the input (idempotent dynamic-import singleton);
  results are client-rendered with `?q=` synced via `replaceState`
  (linkable, back-button-safe); `debouncedSearch` supplies the debounce +
  race guard; JS-off gets a notice plus the blog/glossary indexes. The page
  is noindex AND out of the sitemap. Only `[data-pagefind-body]` articles
  are indexed; chrome (breadcrumbs, TOC, related, pager, CTA) carries
  `data-pagefind-ignore` so results don't surface neighbours' titles.
- ✅ **`is:inline` on intentionally-inline scripts** — otherwise Astro bundles
  them into a `<script src>` and puts a network request on the critical path.

## 2. Hosting & edge (Cloudflare Workers, static assets)

- ✅ **Cloudflare Workers with static assets, not Pages, not a VPS, not
  Firebase.** Static requests: free and unlimited (no bandwidth cap). Worker
  invocations: 100k/day free. Firebase Spark caps at 10GB/month transfer; a
  VPS costs rent and ops. DNS on Cloudflare makes this one dashboard.
- ✅ **`run_worker_first` lists ONLY the routes that need the worker**
  (`/api/*`, `/hi*`, content-collection routes, `/s.js`). Everything else is
  served unmetered from the asset store. This is the free-tier lever — do not
  add routes casually.
- ✅ **One worker (`worker/index.ts`) does all edge logic**: form proxy, sheet
  data proxy, `/hi` rewrites, markdown-twin negotiation, optional analytics
  proxy, permanent redirects, and the posts API in `worker/posts.ts`.
  Two files, no framework, no server.
- ✅ **`html_handling: "drop-trailing-slash"`** — serves `/page.html` at
  `/page` and redirects `/page/` and `/page.html` → `/page`. Trailing-slash
  404s only ever bite links arriving from OUTSIDE, which is where backlinks
  come from. ⚠ Known platform behaviour, measured: these normalisation
  redirects are **307**, not 301, and that is not configurable. Acceptable
  because every page's canonical tag and the sitemap carry the permanence
  signal; forcing 301s would mean routing ALL traffic through the worker,
  which kills the free-tier economics. Redirects you author yourself
  (`_redirects`, zone rules) should still be 301.
- ✅ **`not_found_handling: "404-page"`** — the styled `404.html` serves with
  a real 404 status.
- ✅ **Headers via `public/_headers`** (rules MERGE — the nginx
  "one `add_header` wipes the inherited set" trap class cannot happen).
  Security set: `nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`,
  `X-Frame-Options: SAMEORIGIN`, `Permissions-Policy` (camera/mic/geo/
  payment/usb off, plus `browsing-topics`/`interest-cohort`/`unload` — the
  ad-API opt-outs match the cookieless stance; `unload=()` protects bfcache).
- ✅ **Content-Security-Policy, generated from the built site — never
  hand-listed** (`scripts/generate-csp.mjs`, runs inside `npm run build`).
  `script-src` = `'self'` + a sha256 hash per shipped inline script +
  `'wasm-unsafe-eval'` (Pagefind's index is WebAssembly) + the Google origins
  only when the consent banner actually shipped. Two emitters in lockstep:
  the generator swaps the `# @generated-csp` marker in `dist/_headers`, and
  the worker imports the COMMITTED `worker/csp.generated.json` (CI diffs it —
  a changed inline script fails until the new hashes are committed).
  Decided trade-offs: `style-src` keeps `'unsafe-inline'`
  (`inlineStylesheets: 'always'` puts a per-page `<style>` on every page;
  hashing would mean per-page policies for a vector that needs HTML injection
  first); inline event handlers are BANNED — the generator fails the build if
  one appears, because hashes cannot allow them; `frame-ancestors 'self'`
  mirrors `X-Frame-Options: SAMEORIGIN` — change them together.
- ✅ **Cache-Control by file class**: pages 5 min + must-revalidate;
  `/_astro/*` (fingerprinted) 1 year + immutable; favicons/OG cards 7 days
  (stable URLs must never be immutable — a regenerated favicon has to land).
- ✅ **GitHub Actions are opt-in, not the gate** (20 Sep 2026). `ci.yml` and
  `indexnow.yml` run on manual dispatch only; `publish-post.yml` is gone. The
  ancestor site burned the free Actions minutes on a second copy of the
  battery the hooks already run, and every run then died at job start with
  no runner. So `.githooks/pre-push` → `npm run verify` is the gate, the ship
  steps deploy and ping IndexNow, the daily run's PR inbox publishes API
  posts, and `linkrot.yml` (monthly, minutes, never a gate) is the one
  scheduled workflow. An organisation with the minutes restores the commented
  triggers.
- ✅ **The cadence run deploys itself** (27 Sep 2026, the owner's
  instruction). On the default merge model (`marketing/STRATEGY.md § 9` — the
  one full statement) a `/content-cadence` run commits to `main` on a green
  battery and runs `/ship` steps 2b–7 unattended: regenerate, build, deploy,
  purge, IndexNow + Bing, live smoke. WHY: the battery is the gate under
  either model, so waiting for a human adds no quality — it only leaves
  scheduled posts unreleased and the committed `lastmod` map behind the live
  site. Guards: never on `example.com`, never on a red battery, never without
  `CLOUDFLARE_DEPLOY_TOKEN` — each falls back to a pull request and is named
  in the report. PR review stays documented for a site that wants to read
  before publish.
- 🔧 **If you do enable CI: deploy from it gated on the build** (`needs: build`), not
  Cloudflare's git-connected builds — those deploy on push in parallel with
  CI, so a commit that fails an invariant would ship anyway.
- 🔧 **Zone dashboard settings** (no diff, no history — recorded in
  PLAYBOOK §6): Full (Strict) SSL, Always Use HTTPS,
  www→apex Redirect Rule, Email Obfuscation OFF, Rocket Loader OFF.
- ⬜ **Custom domain attach + www handling** — per site, PLAYBOOK §6.

- ✅ **Posts API on the worker** (`worker/posts.ts`, Sep 2026; published by
  the daily run's PR inbox — there is no publish workflow): the one door for external
  automation to add a post. The worker does only what is mechanical —
  constant-time bearer check, rate limit, a mirror of the blog schema plus the
  rules the build would catch later (author registry, SERP clamp, description
  band, two in-body links, no second h1, no MDX imports), a branch and a PR
  through the GitHub API, a `202` with a status URL. A Worker cannot build or
  deploy, so the daily cadence run's PR inbox does: regenerate
  lastmod/inventory/OG card, verify, merge under STRATEGY.md § 9's merge
  model, then the ship steps. Both secrets unset = 503 and nothing else changes. The judgement half (interlinks,
  glossary, keyword map, voice) is the daily cadence's PR inbox, never the API.
  Rejected: a runtime store the pages read from (breaks the static build, the
  zod gates, twins, llms.txt, cards and search) and a synchronous
  "deployed-or-error" answer (three to five minutes of build cannot live
  inside one HTTP request).

## 3. Data

- ✅ **Every published number lives in `src/data/facts.json` with a `source`
  field** — never typed into markup. A figure on four pages exists once.
  Unverified values carry `verified: false` so they are findable.
- ✅ **Google Sheets is the non-dev data channel, two-stage**:
  build-time snapshot (`scripts/fetch-sheets.mjs` → `src/data/sheets/*.json`,
  committed, diffable, offline-safe) + client-side silent refresh
  (`LiveData.astro` → worker `/api/data/<tab>`, edge-cached 5 min). Static
  page is never blank; JS-off is never wrong; live data is ≤5 min stale.
- ✅ **Two-tab Sheet privacy pattern is the rule**: a private `master` tab
  (all fields, never published) and a published `public` tab that QUERYs
  approved rows and public columns only. The site physically cannot leak
  contact fields because it can never see them.
- ✅ **`privacy.json` drives the privacy page AND its indexability**: while
  `status.draft` is true the page is `noindex` and out of the sitemap — one
  flag, both surfaces, they can never disagree. `TODO` strings render visibly
  as `[TO CONFIRM: …]`.
- ✅ **Site config in one file** (`src/data/site.ts`), domain in
  `src/data/origin.mjs` (plain ESM so node scripts share it).
- ✅ **One publish filter** (`src/data/publishing.mjs`, plain ESM like
  origin.mjs): `isPublished()` = not draft AND `published` not in the future.
  Consumed by every surface — pages, RSS, for-llms, and (via
  `scripts/lib/readContent.mjs`) llms.txt, twins, and lastmod. This predicate
  was previously copied as `!data.draft` in eight places and missing from
  lastmod entirely; a future-dated post now stays off all seven surfaces
  until a build runs after its date. The sitemap needs no filter of its own —
  it derives from built pages, and an unbuilt page cannot be listed; do not
  add a redundant one.

## 4. Forms & email (Google Apps Script)

- ✅ **Plain `<form method="post">` to same-origin `/api/contact`. No fetch,
  no spinner.** Works with JS off; a submission cannot vanish into a failed
  request; the thank-you redirect is a free analytics conversion.
- ✅ **The worker proxies to Apps Script and ALWAYS answers 303 →
  `/contact/thanks`** — the visitor never sees Google's page, and the
  write-capable Apps Script URL never appears in page source.
- ✅ **Client context rides the query string** (`_ip`, `_cc`, `_dev`) because
  Apps Script cannot read request headers. Fixed tokens only — never the raw
  User-Agent (most upstreams can't be trusted with unescaped values).
- ✅ **`CONTACT_SCRIPT_ID` is a Wrangler secret with empty-default
  behaviour**: unset breaks the feature, never the site.
- ✅ **Apps Script (`marketing/apps-script/contact-form.gs`)**: email is the
  durable record (sheet + email written independently); visitor always sees
  success; every branch logged; rejects stored in a `Filtered` tab, not
  discarded (AI agents fill honeypots now); colleagues on **Bcc** (Reply-All
  cannot leak them); `replyTo` = the enquirer; `selfTest()` catches nothing
  on purpose (surfaces missing OAuth scopes); `e.parameters` (plural) detects
  spoofed proxy params; **scopes pinned in `appsscript.json` and the sheet
  reached by binding, not `openById`** — the consent screen asks for this one
  spreadsheet, never the Drive account.
- ✅ **Honeypot named `hp`**, positioned off-screen (not `display:none`),
  `aria-hidden` + `tabindex="-1"` + `autocomplete="off"`. Names like
  `website` are autofill bait that silently rejects real people.
- ✅ **No "submitted too fast" timestamp check** — on a static page any
  rendered timestamp is the BUILD time, so it rejects everyone or no one.
- ✅ **Marketing opt-in is a separate, unticked checkbox** (pre-ticked is not
  consent under GDPR/PDPA/DPDP).
- 🔧 **Deploying the script**: run `selfTest()` in the editor first (triggers
  the OAuth prompts — without it the script "Completes" and writes nothing),
  then Deploy → New deployment; every EDIT needs a new VERSION published.
- ✅ **`/pagefind/*` serves from the free asset path — NOT the worker.**
  `/search` matches no `run_worker_first` glob and is not a twin route;
  don't "helpfully" add either to wrangler.jsonc. Cache tiers in
  `public/_headers`: hashed index/fragment chunks immutable, the stable-URL
  loader + `pagefind-entry.json` (the version manifest naming the chunks)
  stay on the 5-minute page rule.
- ✅ **Rate limiting**: 10 req/min/IP on `/api/contact`, enforced in the
  worker via the `ratelimits` binding in `wrangler.jsonc` (429 +
  `Retry-After`) — the same budget the ancestor's nginx enforced. A WAF
  rate-limiting rule on top (dashboard; free plan includes one rule) is
  optional belt-and-braces.

## 5. Analytics, consent & measurement

- ✅ **Cookieless-by-default: Umami, no consent banner.** Umami sets no
  cookies and stores nothing on the device, so no banner is required — a real
  property worth protecting. Proxied same-origin (`/s.js` + `/api/send`,
  BOTH hops — the tracker derives its endpoint from its own src) so blockers
  can't drop it.
- ✅ **GA4 is supported but consent-gated.** Setting a `measurementId` arms
  `ConsentBanner.astro`, which OWNS the gtag snippet and injects it only on
  Accept. The layout never emits the tag — otherwise the banner is
  decoration. Reject actively clears the `_ga*` cookies.
- ✅ **Every CTA is measured, vendor-neutrally — and CI enforces it.** All
  CTAs / `tel:` / `mailto:` links carry `data-umami-event` +
  `data-umami-event-place` (which SURFACE converted, not just a total).
  Umami binds these natively; with GA4 consent, a small forwarder relays the
  same attributes to `gtag()`. An unmeasured CTA fails CI: conversions leave
  the page, so no pageview ever records them.
- ✅ **Form conversions are pageviews of `/contact/thanks`** — part of why
  the form redirects instead of swapping in a success message.
- ✅ **Attribution is last-touch and honest about it**: `document.referrer` +
  UTM/`ref` params + `/hi/<code>` path, captured by an additive inline
  script. First-touch would need storage; **localStorage/sessionStorage are
  banned repo-wide** and a cookie would need consent.
- ✅ **`/hi/<recipient>` instead of `?utm_source=` on outbound links**: an
  internal rewrite (URL stays in the bar), its own pageview in analytics —
  open-to-click attribution with zero cookies. Header-level
  `X-Robots-Tag: noindex` so per-recipient URLs never hit search.
- ✅ **Analytics disabled outside production builds** — local work files no
  page views.
- ✅ **Consent decision stored in a cookie** (`site_consent`, 180 days,
  SameSite=Lax, Secure) — never web storage. Re-openable from a footer LINK
  (`data-consent-reopen`, a link so it degrades with JS off), which renders
  only when a gated vendor is actually configured.

## 6. SEO (classic)

- ✅ **The About page is the entity source document, and it is DATA** (27 Sep
  2026, `src/pages/about.astro`, `marketing/page-guidelines.md § 3`). Eight
  sections in order: the entity sentence built from `facts.json → company.type`
  and `coreOffering` plus `about.json → icp` (so it cannot drift from the Key
  Facts table), what the company does, what makes it different with rivals
  NAMED, who uses it, the team, how it works, Key Facts as a real HTML table in
  a labelled scroll region, and six FAQs from the one `faq` array that also
  feeds the FAQPage node. Values live in `src/data/facts.json → company` (each
  with its source); prose lives in `src/data/about.json` (no source, because it
  is the company describing itself). THE DECISION, since the handoff left it
  open: **two files, split on whether the thing needs a source.** A number can
  never be edited without its source, and a sentence never needs one.
  - **A value still reading TODO is OMITTED**, from the table and from the
    schema (`src/lib/companyFacts.ts` → `filled()`). WHY: a row reading "TODO"
    is a claim that the company's legal name is TODO, and an engine reads it as
    one; `legalName: "TODO"` or an empty string in `sameAs` is worse than an
    absent key, which the entity-hygiene invariant already fails. The address is
    all-or-nothing: a PostalAddress with a country and no city can place the
    company wrongly, which is worse than not placing it. A named client renders
    only when its `permission` flag is true.
  - `BaseLayout`'s site-wide `Organization` node gains `legalName`,
    `foundingDate`, `address` and `sameAs` from the same facts, on the same
    rule. Those four were the Organization-completeness lever's missing fields.
  - **No em dash anywhere on the page**, checked on the BUILT page's visible
    text by `check-invariants` — not the source, because the text arrives from
    three places at once and a code comment is not the page saying anything.
  - ✅ **One founder record** (27 Sep 2026): `src/data/authors.json`.
    `site.ts → FOUNDER` reads the entry named by `FOUNDER_SLUG`, and
    `facts.json → company.founder` is now a pointer. WHY: the name and LinkedIn
    were in both files, and the graph carried two identities for one human —
    the author page emitted `#author-founder` while every other page pointed at
    `#founder`. `jobTitle` comes from the registry too, so a founder who is also
    the CTO is no longer published as "Founder".
- ✅ **The homepage FAQ renders from the shared component** (27 Sep 2026):
  `<Faq groupName="home" />` plus `faqPageNode()`, where it previously
  hand-built both the `<details>` list and the FAQPage node. The
  visible-answers-match-the-schema invariant and the measured FAQ toggle
  (AGENTS rule 3) now hold on the homepage too.

- ✅ **Canonical, full OG set (+ `og:image` 1200×630 with declared
  dimensions and `og:image:alt`), Twitter card, JSON-LD — all from
  `BaseLayout`,** so no page can forget them. Canonical strips `.html` (never
  canonicalise to a URL the server doesn't hand out). `og:image:alt` /
  `twitter:image:alt` default to the title — accurate because generated cards
  RENDER the title; a page passing a custom `ogImage` should pass
  `ogImageAlt` too. Article pages also emit
  `article:published_time`/`article:modified_time` (modified only when
  `updated` is actually later than `published`), and every page carries
  `<link rel="sitemap">` — a free discovery hint.
- ✅ **`max-image-preview:large` robots meta on every indexable page** —
  Google's stated requirement for large image previews in Discover and
  result cards; without it images fall back to thumbnails. Noindex pages
  keep their plain `noindex, nofollow` directive instead (one meta, never
  both).
- ✅ **`WebSite` schema carries a `SearchAction`** pointing at
  `/search?q={search_term_string}` — honest by construction, because
  `/search` really does answer `?q=` (Pagefind syncs the param). This is the
  sitelinks-search-box eligibility signal; never emit it on a site whose
  search page is removed.
- ✅ **OG cards are skipped for pages that declare their own `ogImage`**
  (`render-pages.mjs` reads the built page's `og:image` meta) — an explicit
  image always wins in BaseLayout precedence, so a generated card for such a
  page is dead weight that could never be referenced.
- ✅ **Every indexable page has its own social card, and it shows the page**
  (`check-invariants`, 20 Sep 2026): `render-pages.mjs` renders one card per
  built page at `/og/<route>.jpg` carrying the brand row (name, tagline,
  domain), the eyebrow, the `<title>`, the `og:description` and the page's
  **lead figure** lifted as inline SVG (§8 Figures) — a page with none gets
  the tagline on a brand panel. No two pages may share a card. On the
  ancestor site a third of the pages previewed as the default card for weeks
  because two collections had cards nothing pointed at and one had none.
  `page.html` mirrors the tokens of `global.css`; change one, change both.
- ✅ **`<title>` clamped to 60 chars** (`clampTitle`: drops ` — clause`, then
  ` | clause`, then cuts at a word boundary; never appends "…" — Google adds
  its own). `og:title` keeps the full string. CI checks built titles.
- ✅ **JSON-LD `@graph`**: `Organization` (`#organization`) + `Person`
  (`#founder`, real profile `sameAs`) site-wide; `BreadcrumbList`, `FAQPage`,
  `BlogPosting` (author by `@id`, `dateModified`) per page type. **Emit a
  field only when the thing exists** — an `image` pointing at a missing file
  is worse than no `image`. Escaped `</script>` (`<`) in the emitter.
- ✅ **Blog `tags` render as plain spans; there are no tag pages** (27 Sep
  2026). They carry the post's `keywords` into JSON-LD and feed the related-
  links scorer, and that is all they do. WHY no `/tag/<slug>` archive: a tag
  page is a thin index of pages that already have a home, competing with the
  collection index for the same query — the layer that earns its own queries
  is the glossary and the keyword map's coverage layers, not a tag cloud.
- ✅ **A glossary entry carries `dateModified` only, no `datePublished`**
  (27 Sep 2026). A definition has no publication event worth asserting: it is
  correct or it is not, and the date that matters is when it was last
  re-checked against its sources. `updated` fills it; `check-invariants`
  requires a source on every entry, which is the freshness signal that counts.
- ✅ **Structured data has visible counterparts, single-sourced.**
  `BreadcrumbList` is mirrored by a visible `<Breadcrumbs />` trail on detail
  pages (CI asserts count+order agree; Google's rich-result guidance expects
  markup to reflect on-page navigation — index pages emit neither, on
  purpose). `FAQPage` and the on-page `<Faq />` accordion render from the ONE
  `faq` frontmatter array via `src/lib/faqSchema.ts` — the schema cannot
  claim a question the page doesn't show. Same rule, same reason: the
  glossary's `alternateName` aliases render as "Also called" in the definition
  list (27 Sep 2026), because a name only the schema knows is a name the page
  does not have. Google stopped showing FAQ rich results for every site on
  7 May 2026, so this markup earns nothing extra in its results. The questions
  stay for the reader and for the assistants that lift them, and the markup
  stays because it is harmless and comes from the same array. `HowTo` markup is fully
  deprecated; don't add it expecting rich results.
- ✅ **Opt-in TOC** (`toc: true` frontmatter, guideline 4+ h2s): plain
  crawlable anchors from Astro's extracted headings
  (`src/lib/toc.ts` + `<Toc />`), no scrollspy, no JS — the value is the
  anchor list (jump-links in SERPs, section-level citability). NOT injected
  into markdown twins: twins are the source markdown and already carry the
  heading structure.
- ✅ **Sitemap `<lastmod>` from git commit dates via a committed map**
  (`src/data/lastmod.json`), never the build clock — "everything changed
  every deploy" is the signal crawlers learn to discard. Routes discovered by
  walking `src/pages` (a hand list goes stale silently). CI regenerates with
  full history and diffs, plus a COVERAGE check against the built sitemap
  (a route missing from both map and sitemap agrees with itself).
- ✅ **Date drift in that map is a NOTE, not a failure** (decided 27 Sep
  2026). A missing route still fails; a date that has moved does not. WHY:
  the answer to drift is to remove the gap, not to fail on it — every deploy
  path now regenerates `lastmod`, the inventory and the cards BEFORE it
  builds (`/ship` step 2b, content-cadence step 8), so the committed map is
  current at the moment it ships. Failing on drift would only ever fail a
  commit that was about to regenerate anyway, and a check that fires on
  correct work is a check people learn to bypass.
- ✅ **noindex ⇔ out of sitemap, always both** (thanks page, draft privacy
  page). Listing a URL you told crawlers to ignore asks them to fetch it.
- ✅ **Favicon pipeline** (`marketing/favicon.mjs`): one `favicon.svg` →
  real `.ico` (16/32/48) + 48/96 PNGs + `apple-touch-icon` **flattened onto a
  solid colour** (iOS composites transparency onto black; Google's crawler
  wants a raster and probes `/favicon.ico` regardless of your HTML).
  Icon `<link>` order in BaseLayout is load-bearing (ico first).
- ✅ **OG cards generated per page from the BUILT HTML** — title,
  description and figure (`marketing/og/render-pages.mjs`) — a card cannot
  claim what the page doesn't say. JPEG not PNG (~5× smaller in-repo). Missing
  card degrades to `/og/default.png`, never a 404 (`ogCard.ts` checks disk),
  and then fails `check-invariants`, so the degradation is a safety net.
- ✅ **RSS** at `/rss.xml`: atom self-link, description from `tldr`,
  `lastBuildDate` from the newest post (not the build clock).
- ✅ **robots.txt open, sitemap referenced** — generated at build
  (`src/pages/robots.txt.ts`) so the Sitemap URL derives from `origin.mjs`
  like every other absolute URL; a domain change needs no manual edit.
- ✅ **One `<h1>` per page (CI-enforced); MDX bodies start at `##`.**
- ✅ **System font stack by default; at most one self-hosted display face.**
  Zero requests and zero font-swap shift out of the box; a site that chooses
  a display face (§8, `--font-display`) self-hosts one woff2 family in
  `public/fonts/` under `font-src 'self'` — never a hosted font service.
- ✅ **THE DEPENDENCY POLICY, stated once.** Dev-time dependencies are
  acceptable; the LIVE SITE ships no new runtime dependency without a
  CHECKLIST entry. Within dev-time there are two classes:
  - **Declared devDependencies** — anything a plain `npm ci` then a command
    must resolve. `pagefind` (the search index must exist wherever dist/ does;
    a ~4MB native binary, not a browser), `eslint-plugin-astro`, `yaml`, and
    the five `unified`/`remark`/`rehype` packages `report-html.mjs` imports.
    Those five were UNDECLARED until 27 Sep 2026 and resolved transitively
    through Astro's own tree, which works until Astro reorganises its
    dependencies and the cadence report breaks for a reason nothing in the
    repo explains. They are pinned at the versions that tree already carries.
  - **Installed ad hoc with `--no-save`** — Playwright, sharp, html-validate,
    axe-core: publish-time or sweep-time tools that keep a 300MB browser out
    of `npm ci`. `scripts/verify.mjs → ensureAll()` installs them in ONE call,
    because sequential `--no-save` installs prune each other (this took down
    the first real CI run).
- ⬜ **Structured-data types beyond the defaults** (Product/Offer, Service,
  LocalBusiness…) — per site. Pattern to follow: one shared node module so
  two pages can never disagree; never add `review`/`aggregateRating` you
  wrote about yourself (self-serving review markup = policy violation, risks
  a manual action to clear an *optional* warning).
- ⬜ **Internationalisation (hreflang, locale routes)** — deliberately out of
  scope: this template is single-locale by design (`SITE.locale` feeds
  `<html lang>` and `og:locale`, nothing else). Going multilingual is a
  structural change, not a setting: locale-prefixed routes, a complete
  reciprocal hreflang matrix with `x-default` (one-directional links are
  ignored), self-canonical per locale (never canonicalise locales to one
  URL), and one hreflang method only. If you need it, design it as its own
  phase — a partial matrix is worse than none.

## 7. AEO / GEO (answer engines)

- ✅ **`llms.txt` + `llms-full.txt` generated from the same sources pages
  render from** (`scripts/generate-llms.mjs`, pre-build) — never
  hand-written, so they cannot drift from the site.
- ✅ **`/for-llms`, a real linked page** whose counts come from
  `getCollection().length`, never typed.
- ✅ **Markdown twins**: a `.md` file beside every content page's `.html`
  (`scripts/markdown-twins.mjs`, post-build), served at the SAME pretty URL
  when `Accept: text/markdown` — with `Vary: Accept` so caches keep the
  bodies apart. Clean markdown for agents, zero extra URLs.
- ✅ **The twins stay on the worker** (decided 27 Sep 2026), which means every
  HTML view of `/blog/*`, `/glossary/*`, `/solutions/*` and `/vs/*` passes
  through a METERED route to answer a header most requests never send. WHY it
  is worth it: one URL per page. The alternative — static `/blog/<slug>.md`
  files — doubles the URL space, splits the canonical signal and gives an
  agent a second address for the same content, to save invocations a small
  site will not spend. **The threshold to revisit:** Cloudflare's free tier is
  100,000 worker invocations a day; a site whose content routes approach that
  should move the twins to static files and drop the routes from
  `run_worker_first` (`marketing/runbook.md` has no row for this — it is a
  growth problem, not a cadence one). `wrangler.jsonc → run_worker_first` is
  the cost lever (AGENTS rule 12): every route on it is metered, everything
  else serves free.
- ✅ **RFC 8288 `Link` headers** pointing every response at `llms.txt` /
  `llms-full.txt` (`rel="describedby"`) and `/for-llms`
  (`rel="service-doc"`) — set in `public/_headers` for assets and mirrored
  in `worker/index.ts` for worker responses (the platform never applies
  `_headers` to those).
- ✅ **Related links by construction** (`src/lib/related.ts` + CI orphan
  check): every detail page links ≥1 topical neighbour — curated `related`
  frontmatter seeds rank first, a deterministic build-time scorer (topic +
  title-token Jaccard via `Intl.Segmenter`, recency decay, small
  same-collection bonus) fills the rest across BOTH collections. Blog posts
  additionally chain chronologically (prev/next with `rel` attrs; blog only —
  glossary has no chronology). Neither block appears in markdown twins
  (chrome, not article content) and both carry `data-pagefind-ignore`.
- ✅ **AI crawlers named explicitly in robots.txt** (GPTBot, OAI-SearchBot,
  ChatGPT-User, ClaudeBot, Claude-User, Claude-SearchBot, PerplexityBot,
  Perplexity-User, Google-Extended, Applebot, Applebot-Extended, CCBot,
  meta-externalagent, Bytespider). The wildcard already permits them —
  naming them documents intent so nobody "tightens" the file blind, and new
  vendor bots get noticed. Know what each governs before blocking
  (Google-Extended = AI answers, NOT search ranking).
- ✅ **Schemas encode the evidence-backed GEO levers** (Aggarwal et al., KDD
  2024 — citations, quotes, statistics help; keyword stuffing hurts):
  required `tldr` (the front-loaded answer), required `sources` (min 1 on
  programmatic pages), glossary `shortDefinition` 40–300 chars ("the 40-word
  answer an LLM will lift"), blog `proprietary` field naming what an LLM
  could not have produced.
- ✅ **Named human author with a real linkable profile on every post**
  (schema-enforced `sameAs`). Non-negotiable.
- ✅ **Bing Webmaster verification slot** — Bing's index feeds Copilot,
  DuckDuckGo and ChatGPT search. Two distribution channels, not one.
- ✅ **IndexNow, plus Bing URL Submission**: key file + a script that submits
  only LIVE sitemap URLs (never the local build — it cannot ping a 404),
  following the sitemap index to its children, with `--min-urls` as a sanity
  floor. Run by `/ship` and by the daily cadence run after every deploy.
  Where `BING_WEBMASTER_API_KEY` is set it also posts the last two days'
  changed URLs (newest first, capped at 100) to Bing's own URL Submission
  API — belt and braces on the one index Copilot and ChatGPT search answer
  from; a quota refusal there is logged, never fatal. Google does not
  participate in IndexNow; the sitemap covers Google. WHY THE WAIT LOOPS WENT
  (27 Sep 2026): they existed for a pipeline where CI fired on a push and
  raced the deploy. The deploy calls this script itself now, so production is
  already the new production — a hundred lines of race handling for a race
  that cannot happen is a hundred lines that can be wrong.

## 8. Accessibility & CSS

- ✅ **Mobile-first, hard rule**: the unprefixed rule is the phone rule;
  `min-width` queries add tablet/desktop. Touch targets ≥44px. No horizontal
  body scroll at any width (wide tables scroll in `.table-scroll`).
- ✅ **Design tokens in one place (`global.css`), colour is measured, not
  eyeballed**: every token that carries or sits behind text clears WCAG AA on
  every band background, and CI sweeps every text node of every built page
  (composites translucent ancestors — Lighthouse samples, this walks).
  The ancestor's hand-picked brand colour measured 2.8:1 across 66 pairs
  including its own primary CTA; an eye is not the instrument.
- ✅ **Ink ramp compressed at the light end** — AA has a floor; the lightest
  grey must clear 4.5:1 on the darkest band. Don't reintroduce a lighter step.
- ✅ **Skip link + `<main id="main">`**; `.sr-only` utility; `:focus-visible`
  outline works on every band; `prefers-reduced-motion` clamps all
  animation/transitions and smooth-scroll.
- ✅ **Source-level a11y lint**: `eslint-plugin-astro` `flat/jsx-a11y-strict`
  (`eslint.config.js`, `npm run lint`, CI step) — catches malformed ARIA in
  templates, which the built-HTML checks structurally cannot. devDependency
  only — see § 6's dependency policy, stated once there.
- ✅ **Motion is opt-in via media query, and needs no JavaScript** — the rule
  and its toolkit are AGENTS rule 14. The decision here is the CHOICE: modern
  CSS (`@starting-style`, `allow-discrete`, `interpolate-size`,
  `::details-content`) over a library, so animation costs no bytes and reduced
  motion is the absence of rules rather than an override block.
- ✅ **Anchor targets clear the sticky header**: `:target
  { scroll-margin-block-start: 5rem }`, plus `scrollbar-gutter: stable` (with
  `overflow-y: scroll` fallback) so short↔tall page navigation never shifts
  layout sideways.
- ✅ **Inputs at `font-size: 1rem`** — anything smaller makes iOS zoom on
  focus.
- ✅ **No Tailwind, on purpose**: arbitrary utility colours would make "no
  unmeasured colour" unenforceable. The token set + contrast sweep IS the
  design system.
- ✅ **The expressive layer** (`global.css`, Sep 2026): a fluid Utopia-style
  type scale (`--step--1 … --step-5`) so type is set once and never re-sized
  per breakpoint; `--font-display` as the single knob for a self-hosted
  display face (`font-src 'self'` — no Google Fonts request); the inverted
  `.band--ink` with its own measured `--on-ink-*` tokens (10.9:1, 8.0:1,
  8.1:1 on `--band-ink`); `.hero--editorial`, `.bento` (asymmetric 6-column
  card grid), `.rail` (numbered list — the numeral is absolutely positioned,
  not a grid cell, because a grid turns each inline run into a cell and the
  text wrapped into the numeral column on first render), `.display`, and
  `.reveal`, which since 23 Dec 2026 lives in `src/styles/motion.css` with the
  rest of the shared scroll motion, zero JS. (Since 23 Dec 2026 the homepage's
  default is the horizon set below; the editorial hero and the bento stay for
  a site that wants them.) `/design-direction` decides a site's
  own and writes `marketing/design-brief.md` — including § 9, the design
  language (what a button, a card, a band, the rail, a table and each
  state mean on this site, each mapped to its token or class). Constraint
  stays the brief: borrow composition, type, colour and rhythm from
  awwwards-class sites, never their WebGL, scroll-jacking or font payloads.
- ✅ **Research before decisions on a new site.** `marketing/brief.md`
  (`/discover`: the current record as a stranger finds it, the owner's
  answers in their own words, the asset register with a home in the repo
  per asset — masters stay in the owner's drive) and `marketing/landscape.md`
  (`/landscape`: the rivals, the ranking pages, the lists and the admired
  sites torn down the same way on a dated grid, the pattern read, the
  owner's verdicts) exist so the thesis, the `/vs/` list, the design
  register and the voice are chosen against something. Both are evidence
  files: they decide nothing, `STRATEGY.md` wins any conflict, and every
  finding is routed to the file that owns it.
- ✅ **Figures: every content page carries a pictograph or infographic**
  (20 Sep 2026). A page with no picture reads as text a machine produced, and
  its social card has nothing to show but a title. `figures:` in frontmatter
  (`src/data/figureSchema.ts` — timeline, flow, steps, bars, tiles, compare,
  web, outline) is drawn by `Figure.astro` as inline SVG from
  `src/lib/figureSvg.ts`: zero JS, painted by the `--viz-*` tokens (three
  identity hues in fixed order, validated for colour-vision separation; text in
  the ink tokens), `<title>`/`<desc>` for screen readers, a visible caption.
  One lead figure renders after the TL;DR and is lifted onto the social card;
  body figures are placed with `<Figure id="…" />` in the MDX (the layout
  passes the component through `<Content components>`; they resolve via
  `src/lib/figureContext.ts`, module state that assumes `build.concurrency`
  stays 1 — `check-parity` guards it). A page that declares none gets its
  collection's automatic figure (`src/lib/figures.ts`: a term among its
  related terms, a post's sections as a path) — the floor, not the target.
  `bars` takes numbers only from `facts.json` (`fact:`, refusing
  `verified: false`) or inline with a `source` that `check-source-rules`
  requires to be one of the entry's own `sources` labels. The twins and
  `llms-full.txt` carry each figure as an italic title-and-caption line.
  `/write-content` § Every piece carries a figure has the picking table.
- ✅ **No dead token references.** A `var(--x)` naming a token that no longer
  exists renders as nothing — an invisible focus outline, an uncoloured link —
  and the hex-literal ban is exactly why such leftovers are references rather
  than colours, so nothing flags them. Rename a token and grep for the old
  name in the same commit.
- ✅ **The design pass has an interview, a sweep, a journey and a proof**
  (27 Sep 2026, the design intake — `marketing/playbook-intake.md`).
  `/design-direction` now starts by asking the owner where the visitor
  goes and what they must feel (§ 0), runs `npm run design:refs` so the
  category's current awwwards entries and the Sites of the Day are read on
  a date (`marketing/design-refs.md`, generated; tags split into register
  vs tech, because a look that needs GSAP is a look this template cannot
  hold; since 28 Sep 2026 also one awwwards Elements table per band —
  hero, header, menu, about, pricing, FAQ, stats, team, CTA, contact,
  footer, blog — because a band is designed one band at a time and the
  whole-site lists never show a pricing table or an About page on its
  own; `scripts/lib/awwwards.mjs` reads each band's mode from the page's
  own filter links, because `/elements/<word>/` for a word awwwards has no
  category for answers 200 with a full grid that is a text search, and a
  sheet that trusted the status would file a search as the category's
  verdict — `services` is exactly such a word), writes the journey — beats, a feeling curve, ONE peak, an ending
  that resolves — before any band (§ 2), decides one signature move and a
  six-dimension fingerprint against the template default (§ 3.10–11), and
  proves the result on contact sheets (`npm run design:shoot`, six frames
  along the scroll, read cold against the curve; the squint test) and the
  measured sweep below. The process is scroll-craft's and taste-skill's,
  with their runtimes refused: every mechanism is CSS (`view()`/`scroll()`
  timelines, `clip-path`, `@property`, `::details-content`).
- ✅ **The house rules and the horizon default** (23 Dec 2026). The owner's
  eight design rules live in `marketing/design-brief.md` and hold on every
  site. The template's own pages were rebuilt to them: `.hero--horizon` with a
  scene under the copy (`Scene.astro`: an approved photograph, else the drawn
  sunrise in `Horizon.astro`), a KPI strip from `facts.json`, `.ledger` in
  place of cards, the contact form in the first screen, thin range sliders and
  scrollbars, a hairline scroll progress and a cross-page `@view-transition`,
  all CSS. **The scene is a sibling below the copy, never behind it**: the
  contrast sweep reads painted background colours, not pixels, so text on a
  picture would pass unmeasured. Display face: Bricolage Grotesque, SIL OFL,
  one 41 KB variable woff2, self-hosted and preloaded.
- ✅ **Generated pictures, with the owner in charge** (23 Dec 2026).
  `npm run design:images` calls fal.ai (no dependency, plain fetch). It prints
  the prompt and the price and sends nothing without `--yes`; proofs are
  gitignored; `--approve` is the only way into `src/assets/generated/`. The
  key goes to fal.run hosts only. The request flow was tested against a stub,
  not the live service. A generated picture is a scene and never evidence.
- ✅ **Every control has every state, in tokens** (27 Sep 2026): one radius
  scale (`--radius-sm` controls · `--radius` panels · `--radius-lg` cards —
  a page whose corners disagree reads as assembled), one ease
  (`--ease-out`) and two durations (`--dur-hover`, `--dur-press`) for every
  UI transition, named properties never `transition: all`; `.btn` has
  hover, focus-visible, active and **disabled** (a measured pair, --ink-3
  on --line-2, not opacity); the card lift is gated to `(hover: hover) and
  (pointer: fine)` so a tap never leaves a card raised; `::selection` and
  `accent-color` follow the brand (the two UA-blue surfaces a design
  forgets); the contact form shows errors inline by `:user-invalid` alone —
  after the field is touched, never on first paint, no JS.
- ✅ **A phone menu, native `<details>`** (27 Sep 2026, `Header.astro`).
  Reverses the earlier CTA-only phone header ("three links did not earn a
  menu"): a destination only reachable from the footer is, on a phone, not
  reachable. Zero JS, keyboard-operable, `::details-content` transition
  inside the motion query, the visible word "Menu" as the accessible name,
  Contact kept as the CTA beside it (one control per action). The header
  row wraps at 200 % text instead of overflowing (WCAG 1.4.4, now measured).
- ⬜ **Dark mode** — not included: it doubles the contrast-audit matrix and
  marketing sites rarely need it. Adding it means re-measuring every token
  pair in both schemes.

## 9. CI invariants (every one exists because it broke somewhere)

**The enforcement ladder, designed for LLM-generated changes**: plausible
generated code drifts from prose rules it never read, so every rule that can
be mechanized is. Three rungs, same scripts at every rung so they cannot
disagree:
- **pre-commit hook** (`.githooks/pre-commit`, ~4s): the source-level tier —
  config parity, source bans, collection routes, image refs, eslint, worker
  tsc. Installed automatically by the package.json `prepare` script
  (`core.hooksPath`).
- **pre-push hook** → **`npm run verify`** (`scripts/verify.mjs`, ~1–3 min):
  the FULL battery below, locally, before anything leaves the machine.
- **CI** (`.github/workflows/ci.yml`): opt-in, manual dispatch only (§2,
  20 Sep 2026). Hooks are advisory (`--no-verify` exists), so an
  organisation with Actions minutes restores the triggers to get a
  non-advisory backstop; without them, the pre-push battery is the gate.

The ladder is self-extending by AGENTS rule 18: any digression from the
architecture that could RECUR gets fixed and then mechanized at the cheapest
rung that can see it, proven red once, and recorded here with its WHY.
Single-page defects get fixed, not checked — a check that guards one page
dilutes the battery.

The battery (`scripts/verify.mjs` locally; `ci.yml` mirrors it when
dispatched), in order:

- ✅ Checkout with `fetch-depth: 0` (lastmod derives from `git log`; depth 1
  = every route dated HEAD).
- ✅ **Source-level a11y lint** (`eslint jsx-a11y-strict`) — malformed ARIA
  never reaches the build.
- ✅ **Every content collection has a route** (a collection with entries and
  no route renders nowhere, silently, forever).
- ✅ **Content image refs resolve to real files**
  (`scripts/check-content-images.mjs`) — a frontmatter `ogImage` string or
  markdown image is not an import; a typo ships a 404 OG card silently.
- ✅ **Config parity + source rules** (`scripts/check-parity.mjs`,
  `scripts/check-source-rules.mjs`) — mechanizes the "must change together"
  pairs that were previously comments: `build.format` ↔ `html_handling`
  (mismatch breaks every route), twin routes in all three places (worker
  `TWIN_PREFIXES` / twins `COLLECTIONS` / `run_worker_first`), static ↔
  worker security-header lockstep, `/search` noindex ↔ sitemap exclusion at
  source level (the built-output invariant sees it after a build; this sees
  it at commit time), **every `src/data/redirects.json` key present
  in `run_worker_first`** (added Sep 2026; WHY: the same silent shape as the
  twin-route rule and worse to review — the redirect and the route list
  each read correctly on their own while the worker never sees the request
  and the visitor gets the 404 page; proven red against an unlisted path),
  and **the `--brand` token ↔ the brand colour in the two social-card HTML
  templates** (27 Sep 2026; WHY: `marketing/og/page.html` and
  `og/default.html` are painted by a headless browser and cannot import a
  token, so their copy of the brand colour was hand-kept — a card still in
  last year's colour is invisible in the repo and visible in every share.
  `marketing/favicon.mjs` needed no rule: it now reads the token. Proven red
  by repainting page.html `#c2410c` — "paints cards in #c2410c, global.css
  says #0f4c81", exit 1);
  plus the repo-wide bans — web storage (AGENTS rule 5) and colour literals
  outside the token files (rule 6) — the two rules statistically most
  likely to be violated by plausible-looking generated code. Two
  content-level rules ride the same script: **banned claims**
  (`voice.json → site.bannedClaims`, regexes for assertions of fact the site
  may not make — a measurement nobody took, a customer that does not exist;
  WHY: the ancestor site's prose rule did not stop the claim regrowing nine
  times in a month, in synonyms the rule never named — match the CLAIM, not
  the verb; empty until /onboard-marketing fills it) and the **SERP title
  clamp** (a frontmatter `title` that `src/lib/clampTitle.ts` would
  HARD-CUT — over 60 characters with no " — " or " | " clause starting
  inside the budget; WHY: the built `<title>` ≤60 invariant passes precisely
  because the clamp did its job, so the promise cut off mid-phrase is
  visible only in the SERP; proven red against the template's own
  Core Web Vitals entry, which it found at 62 characters).
- ✅ `npm run build` = types + zod schemas + render + search index + CSP
  generation in one step.
- ✅ **Committed worker CSP is current** (`git diff` on
  `worker/csp.generated.json` after the build) — a changed inline script
  changes the hashes, and the worker must never serve a different policy
  than the asset layer.
- ✅ Committed lastmod map is current + covers the whole sitemap.
- ✅ One `<h1>` per page · every `<table>` wrapped · `<title>` ≤ 60 chars.
- ✅ **Page titles unique · meta descriptions present, unique, 70–165 chars**
  (bounds on indexable pages only — noindex pages never render a snippet).
  Two pages sharing a title compete for the same query; Google rewrites
  vague descriptions and truncates past ~165.
- ✅ **`dist/_headers` carries the generated CSP** — if the
  `# @generated-csp` marker survives the build, the generator was dropped
  from the pipeline and the site would ship with no CSP, silently.
- ✅ **Built HTML validates** (`html-validate`, recommended preset):
  duplicate ids, invalid nesting, malformed attributes — the classes
  browsers silently repair and crawlers silently don't. One configured
  exclusion: `role="region"` divs, which is the deliberate `.table-scroll`
  pattern (its semantics have their own invariant).
- ✅ **axe-core scan of every built page** (`scripts/check-a11y.mjs`), fails
  on serious/critical: broken ARIA references, accessible-name computation,
  landmark structure — the engine classes the structural greps can't see.
  axe's colour-contrast rule is disabled there because the dedicated sweep
  measures composited backgrounds properly; one defect, one verdict.
- ✅ **No broken internal links** in built HTML (worker-only routes
  whitelisted — the whitelist doubles as the inventory of off-repo routes).
- ✅ **Every CTA carries `data-umami-event`** (unmeasured conversions are
  invisible forever).
- ✅ **Every `<img>` has an `alt` attribute** — empty is a decision
  (decorative), missing is the forgotten case AT reads as a filename.
- ✅ **`target="_blank"` ⇒ `rel` noopener + "new tab" in the accessible
  name** (AGENTS rule 15 mechanized).
- ✅ **No noindex page in the sitemap** — the iron rule, previously enforced
  only by convention.
- ✅ **Pagefind index covers exactly the `data-pagefind-body` pages** — a
  broken postbuild step would otherwise ship a stale or empty search index
  with a green build.
- ✅ **No orphan content pages**: every detail page carries ≥1 related link
  (once its collection has ≥2 entries) — internal linking by construction,
  checked.
- ✅ **Site-wide link graph** (`scripts/check-link-graph.mjs`): no orphan
  content entry (zero *intentional* inbound links — the auto-scorer doesn't
  count), no dead internal link, no junk anchor, and **no identical anchor text
  pointing at two different pages** (added Sep 2026). WHY the last one: reusing
  one anchor for two destinations splits the ranking signal and confuses the
  engine about which page owns the term (site-blueprint § 3); it is scoped to
  in-body content links so the same anchor reused for the SAME target across
  pages — the consistent internal linking we want — is not flagged. Proven red
  against a crafted collision. The half a static check can't see (a new page's
  inbound link must come from an *indexed* page on its target keyword) is worked
  at cadence time from Search Console.
- ✅ **Visible breadcrumbs mirror BreadcrumbList JSON-LD** (count + order,
  entity-decoded) — structured data must reflect the page.
- ✅ **Every `.table-scroll` carries `tabindex="0" role="region"
  aria-label`** — a scroll box only a pointer can move locks keyboard users
  out.
- ✅ WCAG AA contrast sweep of every built page (browser installed in-job),
  with all `<details>` force-opened first — closed FAQ answers are
  display:none and would otherwise never be measured.
- ✅ **Every playbook-intake entry carries a `Source:` line**
  (`check-source-rules`, pre-commit, 28 Sep 2026). WHY: the intake ledger is
  the only record of where a rule came from, and the sources arrive as
  links, pastes, screenshots and PDFs whose files are never committed — so
  the line is the one way back when a source changes or a rule is
  re-argued. Found by the owner asking whether every link shared so far was
  kept: five entries had no way back (a doc named but not
  linked, a PDF and three screenshots with no note that they were files).
  Proven red by deleting one entry's line.
- ✅ **Design-smell sweep** (`scripts/check-design-smells.mjs`, `npm run
  check:design`, 27 Sep 2026; in verify and CI after axe). WHY: the smell
  pass was a prose list read by eye on two screenshots, and every item on
  it is a rule class — it recurs on the next page or the next site and
  each instance looks fine alone. So the half a browser can measure is
  measured on the RENDERED page (computed style, layout boxes; a grep sees
  none of it), at 375 and 1440, motion on: no sideways scroll and nothing
  spilling past the viewport (AGENTS rule 2, previously prose); the
  desktop page intact at 200 % root font (WCAG 1.4.4 — the header's
  non-wrapping flex row failed it on first run and now wraps); touch
  targets ≥44px on buttons, controls, summaries and header links (inline
  text links exempt, as WCAG exempts them; AT-hidden controls skipped —
  the honeypot fired on first run); the hero's first CTA inside a 375×667
  fold; no `background-clip: text`; no `backdrop-filter` outside the
  header; no `transition: all` with a real duration (the computed
  property is "all" on every element by default — only a declared
  duration ≥50 ms counts; the reduced-motion clamp's 0.01 ms flagged the
  whole site on first run); no pictographic glyph in a heading, eyebrow,
  button or summary; at most max(1, ⌈sections/3⌉) `.eyebrow` labels per
  page and none that is a section number (the template homepage carried
  TEN over five bands and was cut to two — the label-over-every-heading
  tell; "404" is a status code and is allowed); no three consecutive
  sibling cards with the same structure, background and width (the bento
  passes because its lead differs); no two adjacent `.band`s with the
  same class list (grouping sections like the glossary's letters are not
  bands and are not counted); no pure #000 as text or background. Proven
  red by injecting a gradient h1, a frosted panel, a "01 / 06" eyebrow,
  `transition: all` and a third identical card into the built homepage —
  five findings — then restored. Loosen a threshold only with a dated
  line here.
- ✅ **Every skill a prompt names exists** (`scripts/lib/prompts.test.mjs`,
  30 Dec 2026). WHY: `marketing/prompts.md` is what a newcomer copies first, and
  a renamed skill would leave them with a command that does nothing. Proven red
  with a made-up skill name.
- ✅ **Boxes, side stripes and tiny text** (`check-design-smells.mjs`,
  30 Dec 2026). Three equal boxes in a row fail whatever their class is
  called (the first version only knew `.card`); so do a box inside a box and a
  thick line down one side of a rounded box; so does text shown under 11px, or
  under 9px in a drawn figure, measured after the drawing is scaled. WHY: every
  figure in the template showed its labels at 4 to 6px on a phone, and the
  footer headings were 10px, while every sweep was green. Figures now stand
  wider than the column on a desktop and scroll sideways on a phone. Proven red by injecting each
  one into a built page.
- ✅ **A second opinion that never blocks** (`scripts/design-scan.mjs`,
  30 Dec 2026). `npm run design:scan` runs a pinned Impeccable over the built
  pages or a live site, telemetry and install scripts off. WHY: our sweep only
  knows the tells we thought of, and this one found the 5px labels. WHY it is
  not in verify: its taste is not the owner's, and a deploy must not depend on
  someone else's download. A finding that is always right moves into
  `check:design`.
- ✅ **A page's rhythm is measured, and only advises** (`scripts/lib/rhythm.mjs`,
  30 Dec 2026). WHY: seoaeogeo.in passed every sweep while three to five
  neighbouring bands were the same size, mostly words, with nothing to look at.
  WHY it does not fail a build: a price page or a legal page is right to be
  plain. The answer to each line is a change or a reason in the brief.
- ✅ **A figure shows something before it is scrolled**
  (`check-design-smells.mjs § blank`, 30 Dec 2026). WHY: keeping drawings at a
  readable size put a two-term web wholly outside a phone's frame, and every
  sweep passed the empty box. Proven red on seoaeogeo.in's three glossary pages.
- ✅ **The first screen does the job** (`check-design-smells.mjs`, 23 Dec 2026).
  Every page's h1 ends, and on a page with a form the first field starts,
  inside the first screen at 375×667 and 1440×900. WHY: the template's own
  contact page opened on an intro and three cards with the form out of sight,
  and nobody noticed because each part looked fine. Proven red by pushing the
  contact page down 900px. A page whose main button is in the first screen and
  outside the form is let off: on seoaeogeo's contact page WhatsApp is the job
  and the form is the second way in.
- ✅ **Page copy is voice-checked too** (`check-voice.mjs`, 23 Dec 2026). WHY:
  the sweep read the content collections only, so the homepage, About, Contact
  and every button shipped unchecked. Banned words and phrases now run over
  `src/pages`, `src/components` and `src/layouts`, along with `fillerPhrases`,
  the mechanical half of "no unnecessary words or clarifications". Proven red
  with "In other words" on the homepage.
- ✅ **Every generated picture is accounted for** (`check-source-rules.mjs`,
  23 Dec 2026). A file in `src/assets/generated/` needs its row in
  `imagery.json` with prompt, model, alt text and approval date, one per slot,
  and every row its file. WHY: nobody can tell a generated office from a real
  one a year later. Proven red with a stray file; unit-tested.
- ✅ **`transition: all` and lone `vh` heights banned at the source rung**
  (`scripts/check-source-rules.mjs`, 27 Sep 2026). WHY: both are one line
  long, both are what a generated stylesheet reaches for first, and both
  are caught before a build (the built sweep sees the first too; the
  second leaves a gap under a collapsing mobile URL bar — AGENTS rule 13 —
  and no built check can see a URL bar). A block with a `vh` height passes
  only if it also declares a `dvh` value; comments are stripped first (a
  comment that SAYS "never transition: all" flagged itself on first run).
  Proven red on Faq.astro, restored; `search.astro`'s 70vh was the one
  real hit and is now stacked vh/svh/dvh.
- ✅ **All built-output invariants live in ONE script**
  (`scripts/check-invariants.mjs`) shared verbatim by CI and
  `npm run verify` — two copies of a check are two checks that drift. It
  collects every failure per run rather than stopping at the first. Additions
  beyond the ones above:
  **every JSON-LD block parses** (a malformed @graph costs rich results
  with no symptom) · **every content page has its markdown twin** (the
  worker falls back to HTML, so a broken generator degrades silently) ·
  **script-src allowlist** (AGENTS rule 17 mechanized — a generated
  "helper script" fails the build, not a review months later) ·
  **canonicals self-consistent** (extensionless, no trailing slash,
  resolving back to the very file that carries them) · **robots.txt has an
  absolute Sitemap line, rss.xml well-formed**.
- ✅ **The posts API is smoke-tested short of a write** (`smoke-worker.mjs`,
  Sep 2026): `wrangler dev` runs with a smoke bearer and a repo var but NO
  GitHub token, so the test can assert 405, 401 (missing and wrong bearer),
  400 on non-JSON, 400 naming every failure on a thin payload (author
  registry and in-body links among them), 400 on a title the SERP clamp
  would hard-cut, and 503 on a VALID payload — proving validation passed and
  the write stopped at the missing token, with no GitHub request ever made.
- ✅ **Worker behavioral smoke test** (`scripts/smoke-worker.mjs`) — the
  worker is the only code with logic and tsc proves nothing about behavior.
  `wrangler dev` against the built dist, asserting every behavior it exists
  to provide: form POST → 303 `/contact/thanks` with the secret unset
  (empty-default rule), GET → 405, unknown data tab → 404, `/hi` rewrite +
  header-level noindex + malformed-code fallthrough, twin negotiation for
  GET **and HEAD** with `Vary: Accept` on both bodies, every
  `src/data/redirects.json` entry → 301 to its target (read from the same JSON
  the worker imports, so a row added there is asserted without anyone
  remembering; `smoke-live` does the same at the edge), security set + the
  committed CSP on every worker response. Deliberately not covered: the
  Apps Script upstream (needs a live secret — stays a PLAYBOOK §8 launch
  step) and the rate limiter (asserting on the local simulator tests the
  simulator).
- ✅ A dispatched `ci.yml` runs the checks only; its deploy job requires a
  `push` event, which a manual dispatch never is, so it fires only for an
  organisation that restores the push trigger. The deploy path is the ship
  steps after a green battery — `/ship` by hand, or the daily cadence run
  itself (`marketing/STRATEGY.md § 9`).
- ✅ **Post-deploy live smoke** (`scripts/smoke-live.mjs`, the last step of
  `/ship`) — the automated subset of
  PLAYBOOK §8: zone redirects
  (www→apex, http→https, trailing slash), real 404s,
  live CSP with hashes, `/hi` + twin negotiation at the edge, machine
  surfaces all 200. Soft-skips green while `origin.mjs` is still
  `example.com` (a red job on day one teaches people to ignore red);
  requests retry so edge propagation doesn't cry wolf. The real form
  submission stays manual — it emails humans.
- ✅ **Homepage og:image is the brand card** (`check-invariants`): the built
  homepage must point at `SITE.ogImage` and no `public/og/index.*` (or the
  older `public/og/pages/home.*`) may exist. `ogCardFor()` prefers any card on disk for a route, so a card run
  that renders `/` silently replaces the brand card — on the ancestor site the
  homepage previewed for six weeks as a lower-cased title fragment over a
  screenshot while its docs said it used the brand card. `render-pages.mjs`
  skips `/`; `index.astro` passes `ogImage={SITE.ogImage}` explicitly.
- ✅ **JSON-LD entity hygiene** (`check-invariants`): no HTML entity survives
  in a `name`/`headline`/`description`; every `sameAs`/`url`/`logo`/`image`
  is an absolute http(s) URL, nothing empty. From the Sep 2026 discovery audit
  of another site, which shipped its brand as `B&#39;spoke` in its own schema
  and four empty `sameAs` strings — invisible on the page, one template edit
  away here.
- ✅ **Organization completeness** (`check-invariants`): `name`, `url`,
  `logo`, `description`, `contactPoint` on every page. The entity every other
  node hangs off; a refactor that drops a field has no symptom on the page.
- ✅ **Collection indexes emit `ItemList`** (`check-invariants`): a top-level
  page linking to ≥3 pages under its own prefix is an index, and an index that
  only describes itself is, to an engine, a page rather than a list. Generic
  so the next collection gets the rule without being listed.
- ✅ **robots.txt never Disallows an answer-engine crawler**
  (`check-invariants`): the open policy is the decision in
  `robots.txt.ts`'s comments; a slipped `Disallow: /` under GPTBot or
  OAI-SearchBot removes the site from the citation path with no symptom.
  The watch list is DERIVED from `scripts/lib/crawlers.mjs` (`ROBOTS_AGENTS`)
  rather than repeated — it was repeated once, and the copy went stale the
  first time the registry grew: six engines were in the registry and outside
  the guard, silently. `*` is watched alongside them because a `Disallow` on
  it takes the site out of every index at once.
- ✅ **Answer-engine crawlers get through the edge** (`smoke-live`): GPTBot,
  OAI-SearchBot, ClaudeBot, PerplexityBot, Bingbot and Googlebot user-agents
  each fetch `/` and `/llms.txt` and must get a plain 200 with no Cloudflare
  challenge. robots.txt permission means nothing if a WAF or "block AI bots"
  toggle 403s them — invisible in analytics, fatal to being cited.
- ✅ **`<title>` length is measured on the decoded string**
  (`check-invariants`): Astro escapes `'` to `&#39;` — five characters for
  one — and a 60-character title read as 64 while the SERP clamp had passed
  it.
- ✅ **Page audit, informational with an opt-in gate** (`npm run
  audit:pages`, `scripts/page-audit.mjs`, 27 Sep 2026): the AI-search page
  checklist (`marketing/page-guidelines.md § 1` — answer first, FAQ ≥3, a
  table or list, a figure, two linked sources, an author, question-shaped
  headings, self-contained section openers, short paragraphs and sentences,
  a number per 200 words, 2–8 in-body links, freshness, the fan-out
  buckets) scored per built content page, worst first, with the first fix
  named; `--page` prints every check; `--min N` turns it into a draft gate
  for /write-content. WHY: a checklist in prose is worked once; the pages
  that drift are the ones nobody re-reads, and the refresh order (lowest
  score with impressions) is otherwise a guess. Never a build gate — the
  invariants own the hard rules.
- ✅ **Owner actions are a parsed ledger, verified every run** (`npm run
  actions`, `scripts/actions.mjs`, 27 Sep 2026): `marketing/ACTIONS.md`
  holds every human action (launch, keys, daily, weekly, monthly,
  quarterly, annual) with a `Check` kind; the script re-verifies each
  mechanical one (a key in the environment, an export's age, the panel's
  age, placeholders, security.txt expiry, the IndexNow key file, open
  questions, listings, the social queue) and `--update` rewrites the marks,
  while manual items are read from their dated **Done:** line and never
  ticked by the script. Runs at session start (with `npm run ask`) and as
  step 0 of every cadence run; the report carries `--markdown`. WHY: "give
  me the Bing key" said in one email is lost by the next; a key that
  disappears, an export that goes stale and a panel that lapses have to flip
  back to open by themselves, and where no API exists the ask has to name
  the how-to every time.
- ✅ **Playbook blocks in the Search Console pull** (`scripts/lib/intent.mjs
  § playbookBlocks`, 27 Sep 2026): `quickWins` (page × query at position ≤5
  whose phrase the page's SOURCE does not say — `scripts/lib/pageText.mjs`
  reads the markdown or `.astro` so it needs no build), `bofu` (buyer shapes
  from `intent.json → bofu` at 4–20, `<competitor>` expanding from
  `intent.json → competitors`) and `competitorQueries`. Printed first in
  the Search Console section, stored in the snapshot, worked in
  content-cadence step 2f–h. WHY: the two cheapest ranking moves there are
  (say the phrase you already rank for; push a buyer query from 7 to 3) sit
  in the page × query dimension that a report sorted by impressions never
  shows.
- ✅ **One scorer per question: the discovery levers live inside the AEO
  report** (`aeoLevers()` in `scripts/lib/aeo.mjs`, printed by `npm run aeo`
  and by `npm run insights`). There was a second script, `audit:discovery`,
  scoring twenty levers; six of them were the funnel's own stages computed a
  different way, so one question had two numbers and a reader had to guess
  which. WHY THE FOLD: the nine levers the invariant battery already FAILS on
  (crawler access, extractable schema, author E-E-A-T, content shape, citation
  density, ItemList, image alt, the machine brief, social cards) do not also
  need a grade — scoring an enforced rule invites "the lever says 92" as an
  argument against a red check. What survives is the six things nothing else
  measures: listings, the prompt panel, the data sheet, Bing verification,
  Organization completeness, commercial coverage. Informational, excluded from
  the funnel's mean by construction, and a lever with no data scores `null`
  with its reason so nobody invents a thing to lift a number.
- ✅ **One list of collections** (`src/data/collections.json`, 27 Sep 2026):
  folder name → route, `twins`, social-card eyebrow, schema type. Eleven
  scripts, the worker and the OG renderer read it; `check-collection-routes`
  fails a content folder that is not declared there, and a route file that is
  missing for one that is. WHY: the same list was hand-kept in eleven places in
  five different shapes, and they had drifted — the twin-presence check, the
  orphan check and the lead-figure check each carried their own
  `['blog','glossary']`. Only `wrangler.jsonc → run_worker_first` stays
  hand-kept, because JSONC config cannot import anything, so exactly ONE parity
  rule survives (`check-parity` rule 2) where there were three.
- ✅ **One publish status, chosen explicitly per check**
  (`scripts/lib/content.mjs`, 27 Sep 2026): `statusOf()` returns
  `draft | scheduled | published`, and every reader states which it wants. WHY:
  three answers to "is this live" coexisted — `isPublished()`, a bare
  `/^draft:\s*true$/m` regex, and `!data.draft` — so a SCHEDULED post counted as
  live in four checks and not in three. A link to one read as dead in the link
  graph while the voice check skipped it, which means a post could go live
  unattended having never been checked. Now: link graph, voice and source rules
  take published + scheduled; the inventory lists all three with a status
  column; twins, llms.txt, lastmod, the sitemap and RSS stay published-only.
- ✅ **Permanent redirects are data, not code** (`src/data/redirects.json`,
  27 Sep 2026): each row carries `to` and a one-line `reason`. `check-parity`
  rule 5 fails a row that is missing from `run_worker_first` or that has no
  reason. WHY: three scripts regex-parsed a TypeScript map out of
  `worker/index.ts` to check it, and a regex over source is a parser nobody
  maintains.
- ✅ **Unit tests, zero dependencies, at the fast tier** (`npm test` →
  `node --test`, 27 Sep 2026): the pure functions behind the judgement calls —
  the SERP clamp (one implementation in `src/lib/clamp.mjs`, shared by
  BaseLayout, the posts API and `check-source-rules`), the posts API's shape
  rules, the BOFU and high-intent classifiers, the AEO funnel's scoring, the
  crawler registry, the CSV reader, the ACTIONS check kinds, the content reader
  and the marketing-file parsers. Wired into `.githooks/pre-commit` and
  `npm run verify`. WHY: the enum drift that broke every API post (§ 1) would
  have been a ten-line test — and writing these found two more defects the same
  day: `classify()` reported the robots OPT-OUT token `Applebot-Extended` as an
  Apple crawler visit (traffic that cannot exist), and the data-sheet field
  reader treated an EMPTY `**Answer:**` as answered, so every open question read
  as closed in the JSON output. Neither was visible in any report.
- ✅ **One brand record for the node scripts** (`src/data/brand.json`,
  27 Sep 2026): name, tagline, meta description and the quotable `brief`.
  `site.ts` spreads it; `generate-llms.mjs` and `og/render-pages.mjs` read the
  same file. WHY: the name and tagline were typed into all three, and
  `marketing/README` had to tell a new site to edit each one — two of the three
  "EDIT FOR YOUR SITE" knobs are gone.
- ✅ **IndexNow submits, and does not wait** (`scripts/indexnow.mjs`,
  27 Sep 2026): reads the live sitemap through its index, submits once to the
  shared IndexNow endpoint, and — where `BING_WEBMASTER_API_KEY` is set — posts
  the last two days' changed URLs (newest first, capped at 100) to Bing's own
  URL Submission API, never fatally. `--changed`, `--expect` and two polling
  loops are gone. WHY: they guarded a race between a push-triggered CI run and
  a deploy. The deploy calls this script itself now, so the race cannot happen,
  and the sitemap read follows the index rather than stopping at
  `sitemap-0.xml` — which silently capped submissions at the first file.
- ✅ **The GenAI export is unzipped by `unzip`, not by a hand-rolled reader**
  (`scripts/lib/genai.mjs`, 27 Sep 2026). WHY: seventy lines walked local file
  headers, inflated deflate entries and scanned forward for a data descriptor —
  every line a guess about a format the runtime already understands, whose
  failure mode is a silently empty report. Where `unzip` is missing the script
  prints the one-line ask instead.
- ✅ **External link rot is checked monthly, never in CI**
  (`.github/workflows/linkrot.yml`, lychee over built HTML, external URLs
  only). Citations rot on someone else's schedule and a flaky third-party
  server must not block a deploy — but a dead `sources` link quietly
  undermines the exact credibility signal the schemas enforce. Fix, archive
  (web.archive.org), or drop; never ignore-list casually.

- ✅ **Scroll-linked animations are written so they survive the build**
  (`scripts/check-motion.mjs`, 23 Dec 2026; source half at pre-commit, browser
  half in verify and CI). WHY: Lightning CSS folds `animation: x linear both`
  and `animation-timeline: view()` into `animation: linear both x view()`,
  which every browser rejects whole. It works in `astro dev` and does nothing
  in the build, so every `.reveal`, the rail, the header's reading line and the
  horizon's drift were dead on this template and on the sites built from it
  from the first day, with every check green. Longhands are left alone.
  Proven red: a folded declaration in a built page, and a timeline renamed so
  the film's rules match nothing. The browser half also fails a move whose
  nearest scroller is an `overflow: hidden` box that never scrolls: ten moves
  on seoaeogeo were dead that way with their longhands in order.
- ✅ **The hero answers the scroll too, and animation never hides a word from a
  crawler** (same script, 23 Dec 2026, owner's rule for every site). WHY: every
  move started as a block came into view, and the hero is in view already, so
  it stood still or played on a clock. It now lifts and fades as it is left
  (`.leave-row`, `.leave-art`), from the first pixel. Two things a crawler would
  have lost, found while building the check: a score drawn by a CSS counter with
  its real number set to `display: none`, and the film, whose stage grew to a
  crawler's 12,000px window and faded its beats out; both are gone. Proven red:
  a headline fading in on load, a paragraph hidden only when motion is on, a
  hero with its moves off, and the film without its height limit.
- ✅ **The page waits for its animations, and only the visitor moves it** (same
  script, `src/components/HoldScroll.astro`). WHY: scrolled past quickly, a
  hero or a film was gone before it had played. The owner's rule for every site,
  23 Dec 2026: hold a forward scroll until the animation on screen has finished,
  the first time only. A film that scrolled the page by itself was tried on one
  site and taken out, so nothing moves the page onward. The check pushes hard
  against the hero and a beat, expects the page to stay, to go back freely and to
  let go within 15 seconds, and expects no hold with reduced motion. The source
  half bans `scrollTo`, `scrollBy`, `scrollIntoView`,
  wheel and touchmove listeners and vertical scroll-snap; the browser half turns
  the wheel and checks that the page went exactly as far, both ways, and that a
  page left alone stays put. Proven red with a script that scrolls and with one
  that swallows the wheel going up.
- ✅ **Shared files have one home** (`scripts/template-shared.json`,
  `scripts/template-sync.mjs`, 23 Dec 2026). WHY: every site carried its own
  copy of the scroll animations, so one site's fix never reached the others.
  `npm run template:check` in the weekly run says when a site has fallen behind.
  It is not in `verify`: a push must not fail because the template moved on.
- ✅ **Every outbound fetch in the worker is caught** (`check-source-rules`,
  23 Dec 2026). WHY: one site served its visitors, and an answer engine's
  crawler, a bare 500 whenever its analytics host was slow, and an upstream
  error could be cached for an hour in place of the script. Now 502 and
  `no-store`. Red on the old code in three places.
- ✅ **Insights snapshots parse** (`check-source-rules`, 23 Dec 2026). WHY:
  without `--silent`, npm's banner goes into the redirected file; one site lost
  thirteen days of history that way.
- ✅ **Search Console clicks come from the property total** (`insights.mjs`,
  `searchConsole.totals`, 23 Dec 2026). WHY: summing the query rows reported 1
  click on a site that had 14, for two weeks: Google withholds rare queries.
  The edge numbers are likewise filtered to the site's own host, because an
  app on the same zone pushed crawler visits off the end of the list.
- ✅ **`lastmod` refuses a shallow clone** (23 Dec 2026). WHY: every page older
  than the clone boundary gets the boundary's date, which looks plausible and
  goes into the sitemap. It fetches the full history first.
- ✅ **`compressHTML: true`, written out** (`astro.config.mjs`, 23 Dec 2026).
  WHY: Astro 7's default drops the line break before a link that starts a line,
  and "late, tell us" shipped as "late,tell us". It leaves a trailing space at
  some line ends, so html-validate's `no-trailing-whitespace` is off.
- ✅ **A deploy is finished when the edge serves all of it**
  (`scripts/settle-live.mjs`, `npm run settle`, 23 Dec 2026). WHY: a new
  version takes a minute or two to reach every location; a visitor in between
  got the new page and a 404 for its images, and the edge kept that 404 for a
  week. It waits for two clean rounds, then purges, then looks again.
- ✅ **Library tests read fixtures, not the site** (`scripts/lib/fixtures`,
  `SITE_CONTENT_ROOT`, 23 Dec 2026). WHY: every site that replaced the demo
  posts, or named a competitor, had to edit the same tests.

- ✅ **One list of what a finished site has, and what proves each item**
  (`scripts/site-checklist.json`, `npm run checklist`, 23 Dec 2026; readable
  copy in `marketing/site-checklist.md`). WHY: the tests existed and nobody
  could say what they covered or missed. Every item names a test, a question
  Claude answers by reading the page, or an ACTIONS id; an item whose test was
  renamed fails. A page is read again only when its words change, and `/ship`
  stops on a page nobody has read. Red on a renamed test, a lost row and an
  unknown action.
- ✅ **Twenty-one rules every site shares** (`scripts/lib/site-rules.mjs`, run by
  `check-invariants`, 23 Dec 2026): trust pages in the footer, legal
  pages in English only (24 Dec 2026, the owner's rule: two texts of one
  contract can disagree, and a live site had its privacy policy in four
  languages), two ways to get in touch, private pages noindex, no archives, no
  placeholder, every page linked, no near
  copies, breadcrumbs, offer data, video data, no rating of ourselves, a
  visible date, a sitemap page, a whole social card, clean addresses, https
  only, image weight, one brand spelling, company data a visitor can see. WHY:
  the template itself had no terms page and an author page without breadcrumb
  data, its social tags claimed 1200×630 for any file, and a live site said
  "Founder name" under a photo. One module, shared,
  so a new rule reaches every site at its next `template:pull`. Each is shown
  red on a broken fixture in `site-rules.test.mjs`. A rule that does not fit a
  site goes in `marketing/site-check.json → na`, with the reason; one that fails
  for a few pages only names them under `except`, and an exception nothing needs
  any more fails.
- ✅ **/sitemap is written after the build** from the built pages
  (`scripts/sitemap-page.mjs`), so a page from a collection, a CMS or a second
  language is listed the day it ships. WHY: the first version read the
  navigation and the collections, and half the sites have pages in neither.
- ✅ **`npm run deploy` runs the page rules and the reading gate first**
  (`predeploy`) and stops when one fails, 23 Dec 2026. WHY: the only guard was
  the pre-push run, which `--no-verify` skips, and a live site published a
  founder bio reading "TODO". A www address that does not redirect is a
  Cloudflare setting, not a file, so only `smoke-live` after the deploy sees it.
- ✅ **The live smoke reads speed, caching and every sitemap page**
  (`smoke-live`, 23 Dec 2026): compression, edge caching, a week or more on
  assets, a first byte within 800 ms, 200 for each address in the sitemap,
  noindex on the search and thanks pages. WHY: all of it is decided in front
  of the origin, where no build check can look.
- ✅ **Reading ease and a contents list in the page audit** (23 Dec 2026):
  Flesch 60 or more, and a contents list past 1,500 words. A guide for a
  rewrite, never a gate.

## 10. Repo conventions

- ✅ `src/assets` = processed/hashed by the image pipeline; `public/` =
  byte-for-byte at stable URLs. Fixed-URL files (favicons, verification
  files, `.well-known/`) MUST be in `public/`. (robots.txt is the one
  exception: a generated route, so its Sitemap URL derives from
  `origin.mjs`.)
- ✅ `scripts/` = what CI runs (no heavyweight deps); `marketing/` = what a
  human runs at publish time (may install a headless browser ad hoc).
- ✅ **Generate, commit the output, never hand-edit the output** (llms.txt,
  favicons, OG cards, lastmod.json, sheet snapshots).
- ✅ **The operating model — which file owns which rule — is
  `AGENTS.md § Content rules`**, one table row per rule. Two decisions
  belong here because they are conventions rather than rules: every one of
  those files is **parsed** by a script, so its format is load-bearing
  (`ACTIONS.md` by `scripts/actions.mjs`, `DATA-SHEET.md` and
  `link-targets.md` by `scripts/data-sheet.mjs`); and `npm run ask` runs from
  the `.claude/settings.json` SessionStart hook, so anyone opening the repo
  sees what is blocked before they start.
- ✅ **`marketing/DATA-SHEET.md` holds questions, never answers.** An answer
  moves to `facts.json` or its own data file with a source, and the question
  is marked ✅ with a pointer — otherwise the sheet becomes a second,
  unsourced copy of the facts.
- ✅ Sections shared between routes live in one component and are imported,
  never copied — two pages meant to agree then cannot drift.
- ✅ **Glossary categories are a closed vocabulary** (`src/data/taxonomy.ts`
  → `z.enum`): a typo'd category fails the build instead of shipping a
  one-entry group; the index renders groups in declared (pedagogical) order.
  Adding a category is one line in taxonomy.ts.
- ✅ **Frontmatter scaffolds** in `.vscode/frontmatter.code-snippets`
  (`blog-post`, `glossary-entry`) mirror the zod schemas so contributors
  never meet a schema error blind. Keep in step with content.config.ts.
- ❌ **`astro:env` evaluated 2026-08-12, rejected** — verification tokens and
  analytics IDs are committed-by-design in `site.ts` (see the bullet above);
  nothing client-visible varies per deployment, so a typed env schema would
  create the drift the current design prevents. The only deploy-varying
  value (`UMAMI_UPSTREAM`) is already a wrangler var.
- 🔧 `.well-known/security.txt` (RFC 9116) — so a researcher has somewhere
  better than a public issue. Ships with `example.com` placeholders: set
  `Contact`, `Canonical` (RFC 9116 makes it assert which host the file
  belongs to) and `Expires` (~1 year out) for your domain. Static file,
  nothing generates it.
- ✅ **Git hooks ship in-repo** (`.githooks/`, activated by the package.json
  `prepare` script setting `core.hooksPath` on every install — no husky, no
  dependency). pre-commit = the fast source tier (~4s); pre-push =
  `npm run verify`, the full battery. `--no-verify` is the documented
  escape hatch; with Actions opt-in (§2) the battery on push is the gate,
  and a site that wants a non-advisory backstop restores the CI triggers.
- ✅ Prettier (+ astro plugin) & `.editorconfig` committed.
- ✅ **Verification tokens and analytics website IDs live in the repo**
  (public by design, next to their config so they can't drift); **API keys
  and script IDs never do** (Wrangler secrets / GH Actions secrets).

## 11. Deliberately rejected (do not quietly reintroduce)

- ❌ **A CMS** — drops the zod enforcement that makes content rules real.
- ❌ **Tailwind / arbitrary hex in components** — breaks measured contrast.
- ❌ **Hosted web fonts** (Google Fonts and the like) — a third-party request, a consent question and layout shift for no measurable win; a self-hosted display face is the one allowed form (§6, §8).
- ❌ **localStorage / sessionStorage** — anywhere, for anything.
- ❌ **fetch()-based form submission** — the no-JS POST + 303 is sturdier.
- ❌ **GA4 as the default** — it drags a consent banner into every page for
  data Umami gives you without one.
- ❌ **`?utm_source=` on outbound links you control** — `/hi/<code>` reads
  as a page made for the recipient, not a list entry.
- ❌ **Hidden links to "fix" deliberately-unlinked pages** — crawler-visible,
  user-invisible links are cloaking; Google penalises it.
- ❌ **Self-written review/rating markup** — policy violation; a manual
  action costs more than an uncleaned optional warning.
- ❌ **Pre-ticked consent of any kind.**
