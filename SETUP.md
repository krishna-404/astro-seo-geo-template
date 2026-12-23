# SETUP — turning this template into a real site, in order

This is the walkthrough for a NEW site: every per-site value, in dependency
order, each phase ending with a verification you can run. It exists because
the values below are scattered across a dozen files by design (each lives
next to what it configures), which means nothing but this list makes you
visit all of them — and the ones you skip won't fail a build; they'll ship
as `Example Co` in your OG cards and `hello@example.com` in your footer.

**Do phases 0–2 before writing any content.** Once the blog work starts,
nobody comes back for the hygiene items — that is what this file is for.

The placeholder convention: everything that needs your value says `TODO`,
`example.com`, or `Example Co`. At any point,

```bash
grep -rn "TODO\|example\.com\|Example Co" src public wrangler.jsonc marketing --include='*.*'
```

lists what's still yours to do. **Phase 2 is not done until that grep is
clean** (the exceptions it may legitimately still show: `privacy.json` and `terms.json`
TODOs render as visible `[TO CONFIRM: …]` markers and block nothing — clear
them in phase 4; `productSchema.example.ts` is reference code, delete it if
unused).

**Prefer the conversation to the checklist.** `/new-site` walks every phase
below in order, puts each decision to you with current best-in-class examples
fetched live (awwwards for design, the category's best sites for copy, the
regulator's page for consent, the ranking pages for each money query), and
writes every answer into the file that owns it. This file remains the list of
where each value lives; the skill is how a new site gets through it well.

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

This file tells you WHERE each value goes; the others tell you WHY it is
built that way.

---

## Phase 0 — decide (nothing in the repo yet)

Before the three decisions below, two conversations that make them cheap:
`/discover` (the brief — why now, the one job, who signs off, what exists,
what is off-limits — and the asset intake: logo, colours, fonts with
licences, screenshots, photography, copy, proof with permission, legal
identity, access; written to `marketing/brief.md`) and `/landscape` (six to
ten sites the buyer compares you with, torn down the same way and put to you
for a verdict; written to `marketing/landscape.md`). Both ask you their
questions in the session, as you run them — only what you defer ("don't
know", "not yet", "I have to check") becomes a DATA-SHEET question to answer
later. Neither touches the repo's config; both are what every later phase
reads first.

Three decisions that are cheap now and unrecoverable later (PLAYBOOK §0):

- [ ] **One buyer, one primary conversion action.** Every page's CTA
      hierarchy falls out of this.
- [ ] **One canonical domain.** Every other host (www, legacy, vanity) will
      301 to it. Splitting authority is unrecoverable without a migration.
- [ ] **Cold-email sending domains stay separate** — never linked from the
      site, never hosting anything.

## Phase 1 — identity (all in-repo, no accounts, no deploys)

Work top to bottom; later files read earlier ones.

- [ ] `src/data/origin.mjs` — the domain. One line; every absolute URL on
      every surface (canonicals, sitemap, robots, llms.txt, schema) derives
      from it.
- [ ] `scripts/generate-llms.mjs` — the `LLMS` block at the top (name,
      tagline, description): a node script cannot import `site.ts`, so this
      is the second copy, and `public/llms.txt` says `Example Co` until it is
      edited (marketing/README § The "EDIT FOR YOUR SITE" convention).
- [ ] `src/data/site.ts` — the brand contract: `name`, `tagline`,
      `description` (120–165 chars — CI enforces the bounds on every
      indexable page), `locale`, `themeColor`, nav, contact channels,
      `FOUNDER` (real person, real LinkedIn — the schema and every byline
      key on it). Leave `ANALYTICS` and `VERIFICATION` empty for now
      (phase 4).
- [ ] `src/data/facts.json` — replace the founder TODOs, delete the
      `example` block, add your real numbers WITH sources. The rule (AGENTS
      rule 1): no number is ever typed into markup — pages import from here.
- [ ] `src/data/taxonomy.ts` — the glossary categories your content will
      actually use (closed vocabulary; a typo'd category fails the build).
- [ ] **Brand colour + favicon**: replace `public/favicon.svg`; set the
      tokens in `src/styles/global.css`; update the `BRAND_BG` literal in
      `marketing/favicon.mjs`, the `:root` tokens in `marketing/og/page.html`
      (they mirror `global.css`), and `--brand` in `marketing/og/default.html`; then
      `node marketing/favicon.mjs`. ⚠ Colour is measured, not eyeballed:
      `npm run build && npm run check:contrast` — do not ship a colour the
      checker rejects; darken it until it passes.
- [ ] **The fal.ai key** (optional, and worth asking for now) — realistic
      pictures for the hero and key pages. Create one at
      <https://fal.ai/dashboard/keys>, add a little credit, then make it
      available as `FAL_KEY`: in `.env.local` (gitignored) and exported in
      your shell on your own machine, or as a secret on the cloud
      environment. In a Claude Code cloud session, ask Claude to request the
      credential for `queue.fal.run` (header `Authorization`, prefix `Key`);
      the value is added on the way out, so set `FAL_KEY=proxy` for the
      command. Allow the hosts `queue.fal.run`, `v3.fal.media` and
      `v3b.fal.media` if the network is limited. Never paste the key in a
      chat or commit it. `npm run design:images` says whether it is set.
      Without it the site keeps the drawn horizon.
- [ ] **Design direction** — run `/design-direction` before anyone outside
      the team sees the site. It interviews the owner on the visitor's
      journey (what they meet first, what they must believe, the one moment
      they will remember), then **looks before deciding**: `npm run
      design:refs -- --category <slug>` writes `marketing/design-refs.md`
      with the category's current awwwards entries, the latest Sites of
      the Day and one awwwards Elements table per band (hero, about,
      pricing, FAQ, stats, team, CTA, contact, footer), live URLs and tags
      (register tags to borrow, tech tags to refuse), plus the galleries and a standing list of the best-designed
      product sites. **It shows you two or three design themes and two or
      three picture themes, and applies nothing until you approve one of
      each.** It decides type, colour, layout motif, motion, states,
      one signature move and the fingerprint inside the template's
      constraints (AA measured, CSS-only motion, no client JS, LCP), writes
      `marketing/design-brief.md` and applies it through the tokens in
      `global.css` — `--font-display` (self-hosted woff2 in `public/fonts/`,
      `font-src 'self'`), the fluid `--step-*` scale, the band and
      `--on-ink-*` tokens, the radius and ease scale — and the patterns the
      homepage already uses (horizon hero, KPI strip, numbered rail, ledger,
      inverted band, scroll reveal, the phone menu). Then it proves it: `npm run
      check:design` (the measured smell sweep, in CI) and `npm run
      design:shoot` (the contact sheets the owner signs off on). A site
      that skips this ships the template's look, and a buyer reads
      "template" as "nobody is home".
- [ ] `public/.well-known/security.txt` — `Contact`, `Canonical` (your real
      host — RFC 9116 makes the file assert which host it belongs to, so a
      wrong value is worse than none), `Expires` ~1 year out. Put the annual
      renewal in your calendar now (ACTIONS A-Y01 — an expired file reads as
      an unmaintained site to exactly the audience it exists for).
- [ ] `wrangler.jsonc` — rename the worker (`"name"`).
- [ ] Page copy: `src/pages/index.astro`, `contact.astro` — rewrite the
      template's self-describing copy (including the homepage FAQ array,
      which feeds both the accordion and the FAQPage schema).
- [ ] The About page is DATA, not markup: `src/pages/about.astro` renders the
      eight sections of `marketing/page-guidelines.md § 3` from two files and
      needs no editing. Fill `src/data/facts.json → company` (the Key Facts
      rows and the Organization node: `legalName`, `type`, `founded`,
      `headquarters`, `coreOffering`, `pricing`, `contractTerms`, `services`,
      `communication`, `notableClients`, `customersServed`,
      `projectsDelivered`, `competitors`, `social` — each with its source) and
      `src/data/about.json` (the prose: the ICP, the services' sentences, the
      five differentiators with rivals named, the ICP segments, the founder
      and origin story, how it works, and the six FAQs). **A value still
      reading TODO is OMITTED from the page and from the schema, never
      rendered** — so the page is honest from the first build and gets fuller
      as you fill it. Keep `company.competitors` in step with
      `intent.json → competitors` (check-parity rule 6). The founder is ONE
      record, in `src/data/authors.json`. ACTIONS A-L13 wants the facts
      approved in writing before launch; A-Q03 re-confirms them quarterly.
- [ ] Sample content: the entries in `src/content/blog/` and
      `src/content/glossary/` carry `TODO Founder Name` authors. Replace
      them with your first real entries — or fix their frontmatter if you
      keep them as drafts while learning the schema shape.

**Verify:** `npm ci && npm run build` is green (zod tells you exactly which
frontmatter field it hates), `npm run check` passes, and the placeholder
grep above is clean apart from the two stated exceptions. (`npm ci` also
activates the git hooks — from here on, commits run the fast checks and
pushes run the full battery automatically.)

## Phase 2 — generated surfaces (two-build rule)

Generated files are committed, never hand-edited (AGENTS rule 9). Anything
that checks for a generated file needs two builds: one to emit what the
generator reads, one to pick the result up.

- [ ] `node marketing/og/render-pages.mjs` (Playwright, installed ad hoc)
      — one social card per built page at `/og/<route>.jpg`, carrying the
      brand row, the title, the description and the page's lead figure
      (CHECKLIST §9); set `SITE_NAME` and `TAGLINE` at the top of the script
      and mirror the `global.css` tokens in `marketing/og/page.html` first.
      Then rebuild so pages reference them; `check-invariants` fails an
      indexable page without its own card.
- [ ] `npm run lastmod` — the git-derived sitemap dates (`npm run verify`
      regenerates and diffs, so a stale map fails there, not silently).
- [ ] `npm run build` once more; commit everything it changed
      (`public/llms*.txt`, `src/data/lastmod.json`, OG cards, favicons,
      `worker/csp.generated.json` — the CSP hashes derive from your built
      inline scripts and `verify` diffs the committed copy).

**Verify:** `npm run verify` — the full local battery (build, invariants,
worker smoke, HTML validity, contrast, axe). This is the command the pre-push
hook runs, and it is the gate — the template ships no automatic CI
(CHECKLIST §2: Actions minutes are metered).
Then `git status` clean after a fresh `npm run build` — if a build dirties a
committed generated file, commit it; that is the contract.

## Phase 3 — first deploy + the dashboard

- [ ] `npx wrangler login`, then `npm run deploy` for a first
      `*.workers.dev` deploy; attach the custom domain (Workers → Domains &
      Routes).
- [ ] Push to GitHub. Deploys run from the session (`/ship`: build, `npm run
      deploy`, purge, live smoke, `npm run indexnow`) with
      `CLOUDFLARE_DEPLOY_TOKEN` and `CLOUDFLARE_ZONE_ID` in the session's
      environment (token scoped Edit Workers + Cache Purge — never a Global
      API Key; ACTIONS A-K06). Cloudflare's own git-connected builds stay OFF
      (they would deploy in parallel and skip the invariants). If your
      organisation has Actions minutes and wants CI as well, restore the
      triggers in `.github/workflows/ci.yml` and add the token as a repo
      secret (CHECKLIST §2).
- [ ] Walk PLAYBOOK §6 top to bottom — SSL Full (Strict),
      www→apex redirect, the OFF-switches (Rocket Loader,
      Email Obfuscation, Auto Minify, Hotlink Protection), **and the DNS
      records nobody remembers: SPF `-all` + DMARC `p=reject` (yes, even
      though the domain sends no mail — an unprotected domain can be spoofed
      and the damage lands on you) + CAA.** Record any deviation in
      PLAYBOOK §6 in the same commit.

**Verify:** the curl battery in PLAYBOOK §8, against the LIVE site. Most of
what this template encodes is invisible until something in front of the
origin breaks it.

## Phase 4 — services (each independent; site works without all of them)

- [ ] **Forms**: Google Sheet → Extensions → Apps Script **from inside that
      sheet** (a standalone project cannot have the narrow permission) → paste
      `marketing/apps-script/contact-form.gs`, set its config constants but
      **leave `SHEET_ID` empty**, then Project Settings → show the manifest and
      paste `marketing/apps-script/appsscript.json` — that file is what keeps
      the consent screen to "this spreadsheet" + "send email as you" instead of
      every spreadsheet in the account. Run `selfTest()` IN THE EDITOR first (it
      triggers the OAuth prompts — skipping it is why deployed scripts
      "Complete" and write nothing) and **read the prompt**: anything about
      Drive means the manifest did not save. Deploy → Web app, then
      `npx wrangler secret put CONTACT_SCRIPT_ID`.
      ⚠ Verify the failure path, not the redirect: submit the real form and
      check the row lands in the Sheet AND the email arrives.
      Detail, including how to narrow an already-granted wide scope:
      `marketing/apps-script/README.md`.
- [ ] **Analytics**: read README § Analytics first. Umami (cookieless, no
      banner): `ANALYTICS.umami` in `site.ts` + `UMAMI_UPSTREAM` in
      `wrangler.jsonc` — both hops or neither. GA4 instead: `measurementId`
      arms the consent banner automatically; update
      `src/data/privacy.json` in the same commit (AGENTS rule 4).
- [ ] **Cadence report email**: the content engine's run report reuses the
      form's Apps Script — no new vendor. In `contact-form.gs`, set
      `REPORT_TOKEN` to a long random string (`openssl rand -hex 24`) and
      re-deploy the web app; give the cadence session the same value as the
      `CADENCE_REPORT_TOKEN` env var. Each run then POSTs
      `action=report` to `/api/contact`, which emails the summary to
      `NOTIFY_TO` and appends it to the sheet's Reports tab. Token unset =
      channel off; attempts land quarantined in Filtered.
- [ ] **Insights read-back** (`npm run insights`): a read-only pull of the
      three measurement surfaces — Umami (what humans with JS did), Search
      Console (what Google showed and what got clicked, the only source that
      sees demand you did NOT convert), Cloudflare edge (every request,
      crawlers and answer engines included). Each section soft-skips until
      its credentials exist, all read-only, all env vars, never committed:
      `UMAMI_URL` + `UMAMI_WEBSITE_ID` + `UMAMI_BEARER_TOKEN` (or
      `UMAMI_USERNAME`/`UMAMI_PASSWORD`); `GSC_SA_KEY` (base64 of a Google
      service-account JSON key, the SA email added as a restricted user on
      the `sc-domain:` property); `CLOUDFLARE_READ_ANALYTICS` (token scoped
      Zone:Read + Analytics:Read only). `--inspect` runs URL Inspection over
      the live sitemap and explains any page that is not indexed.
      **Two more surfaces, both optional and both about answer engines:**
      the Search Console **Generative AI** report (Performance → Generative
      AI — impressions inside AI Overviews and AI Mode) has no API, so once
      a week export it (date range *Last 28 days* → Export → Download CSV)
      and drop the zip in `marketing/insights/genai/` as
      `genai-YYYY-MM-DD.zip`; the script reads the newest one and joins it
      with the web rows (`marketing/insights/genai/README.md`). And
      `BING_WEBMASTER_API_KEY` (Bing Webmaster Tools → Settings → API
      access → Generate) reads back the index that feeds Copilot and
      ChatGPT search: query rows, per-page impressions, how many pages are
      in Bing's index, crawl errors. ⚠ Set this one even if Bing's search
      market share is irrelevant to you — it is the only automatic read of
      the index two of the three biggest assistants answer from, and
      without it stage 3 of the answer-engine funnel below is a blind spot
      on its Google half.
- [ ] **Answer-engine funnel — "how are we doing on AEO and GEO"**
      (`npm run aeo`, and the first section of every `npm run insights`).
      Five stages, each capped by the one above it: **reachable** (the
      answering agents get a page, not a 403) → **ingested** (which engines
      actually crawl) → **indexed** (Bing's and Google's counts against the
      sitemap) → **shown** (inside an answer) → **followed** (a citation
      somebody clicked). Stages 1, 2 and 5 are fully automatic once
      `CLOUDFLARE_READ_ANALYTICS` and Umami are set; stage 3 becomes
      automatic with `BING_WEBMASTER_API_KEY`; stage 4 is the one Google
      still withholds from every API, so it scores from a proxy
      (prompt-shaped query impressions, capped at 60) until a Generative AI
      export lands. The report says per stage which of those it is, so the
      blind spots are never silent. `npm run aeo -- --trend` scores every
      committed snapshot to show the funnel moving.
      `npm run aeo` also prints the six off-funnel levers (listings, the
      prompt panel, the data sheet, Bing verification, Organization
      completeness, commercial coverage) read from the repo and the build —
      run it after the first pull to see where the site stands.
- [ ] **Terms page**: fill `terms.json`, have the owner approve the wording,
      then flip its `status.draft` to `false` (ACTIONS A-C01).
- [ ] **The checklist**: `npm run checklist` shows what is left. Local
      business? Fill `facts.json → company.local` and claim the Google profile
      (ACTIONS A-C02).
- [ ] **Privacy page**: clear the `privacy.json` TODOs, then flip
      `status.draft` to `false` — one flag publishes it and its
      indexability together.
- [ ] **Posts API (optional)** — `POST /api/posts` lets external automation
      submit a blog post (`worker/posts.ts`): the worker validates it against
      the blog schema and the source rules, writes it to an `api/post/*`
      branch through GitHub and opens a PR; the daily cadence run's PR inbox
      regenerates lastmod, inventory and the social card (a post may carry
      `figures` — CHECKLIST §8), runs `npm run verify`, merges under
      STRATEGY.md's merge model and ships (there is no publish workflow —
      GitHub Actions are opt-in, CHECKLIST §2). Two worker secrets:
      `POSTS_API_TOKEN` (the caller's bearer) and `GITHUB_POSTS_TOKEN` (a
      fine-grained PAT, Contents + Pull requests read/write on this repo
      only); `GITHUB_REPO` in `wrangler.jsonc`. Either secret unset =
      the route answers 503 and nothing else changes. `npm run smoke:worker`
      exercises every answer short of a GitHub write. The daily cadence's PR
      inbox does the judgement half on every post that lands (interlinks,
      glossary, keyword map) — see the content-cadence skill.
- [ ] **Search engines**: GSC (domain property via DNS TXT), Bing Webmaster
      (`VERIFICATION.bing` in site.ts), submit the sitemap in both;
      IndexNow key file `public/<key>.txt` (`/ship` and the daily run submit
      after each deploy; `indexnow.yml` is manual dispatch only). With
      `BING_WEBMASTER_API_KEY` set the same run also submits the last two
      days' changed URLs to Bing URL Submission — the key does two jobs, the
      insights read-back and the submission.
- [ ] **Live data (optional)**: two-tab Sheet pattern (CHECKLIST §3 — the
      published tab physically cannot leak contact fields), tab URL into
      `src/data/sheets.config.json`, `<LiveData />` on the page.

**Verify:** PLAYBOOK §8 "Behaviour" list — form → Sheet + email, honeypot →
`Filtered` tab, analytics records a pageview (a tag in the HTML proves
nothing), JS-off still renders and submits.

## Phase 5 — content, and staying healthy

Now write — and pick what to write from evidence, not guesswork:
`npm run insights` (Phase 4) shows the queries, positions and indexing state;
impressions at position 4–20 are the shortlist, impressions at position 50+
mean the page needs links and authority, not a better title. The rules that
bite are AGENTS § Content: named human author with
a real profile, `tldr` front-loads the answer, `sources` on anything factual,
FAQ answers only in frontmatter, `toc: true` at 4+ headings, and at least
2 in-body internal links per post — the last is enforced by
`check-source-rules`. There is no cap on posts per day or per week; the gates
are quality gates. Scheduled posts:
future-date `published` and schedule a build for that day (PLAYBOOK §2).

**The content engine.** Fourteen skills in `.claude/skills/` run the whole
loop (/new-site, /discover, /landscape, /onboard-marketing,
/design-direction, /keyword-map, /interview, /write-content,
/refresh-anti-ai-rules, /insights-review, /content-cadence, /launch,
/ingest-playbook, /ship), and its
memory lives in `marketing/`. Read `marketing/site-blueprint.md`
first — it is the transferable doctrine (page-type taxonomy, keyword→content
mapping, interlinking, conversion, AEO/GEO levers, the straightforward house
voice) that everything below is an instance of.

1. Run **/onboard-marketing** once — it interviews you and fills
   `marketing/STRATEGY.md`, `VOICE-GUIDE.md`, `writer-brief.md` and the
   `voice.json` site layer, then hands off to **/keyword-map** to turn your
   clusters and page-type plan into `marketing/keyword-map.md` (the query→page
   map + a ranked build backlog). Until then those files carry TODOs and the
   engine has no strategy to execute.
2. Run **/interview** whenever you have been out in the world — meetings,
   calls, things noticed. It captures dated entries in
   `marketing/field-notes.md`: the richest proprietary fuel — and an
   add-on, never a gate. **The fuel rule:** every post cites its fuel — a
   field note, a primary-source news event (`marketing/news-log.md`), a
   verified social-sweep finding, or an insights finding. The engine keeps
   running whether or not you ever run /interview; skipping it just means
   the internet-derived channels carry the whole load. No fuel anywhere,
   no filler.
3. Schedule **/content-cadence** as a recurring Routine (claude.ai → your
   site's repo environment → schedule a Routine, or ask Claude Code to
   create one) with a prompt like:
   > Run /content-cadence. Daily mode on weekdays; weekly mode on Monday.
   Daily runs measure (insights snapshot + deltas), work the high-intent
   queries first, make one to three evidence-backed improvements, log news
   candidates, and email you the report — including the 10 URLs to paste
   into Search Console's "Request indexing" by hand, which the API cannot
   do. Weekly runs additionally refresh the anti-AI rules from their public
   sources (sweeping the latest posts for newly landed tells), do the
   writing run and the tools sweep, and maintain the keyword map, data
   sheet and link targets. **Who merges and who deploys is
   `marketing/STRATEGY.md § 9`; the default commits to `main` on a green
   battery and runs the ship steps itself.** Give the Routine's environment
   the insights credentials and `CADENCE_REPORT_TOKEN` (both above), plus
   `CLOUDFLARE_DEPLOY_TOKEN` and `CLOUDFLARE_ZONE_ID` so it can deploy and
   purge, and `BING_WEBMASTER_API_KEY` so it can tell Bing on the way out.
   Without the deploy token the run opens a pull request instead and says so;
   without the zone id it deploys and skips the purge (pages self-refresh in
   five minutes); without the Bing key IndexNow still reaches Bing through the
   shared endpoint. Schedule exactly one firing a day: a second scheduled
   firing on the same date stands down by design, and a Routine recreated
   while the old one still exists is the usual cause.
3b. **Give the run its keys, and know your half.** `npm run actions`
   prints every human action the engine depends on — the keys the scripts
   need (Search Console, Cloudflare, Umami, Bing, the report token, the
   deploy token), the launch items, and the daily, weekly, monthly and
   quarterly things a site dies without — and verifies each one that can be
   verified on every run. `marketing/ACTIONS.md` is the ledger; tick a
   manual item by dating it; `marketing/runbook.md` is the full list of who
   does what each day and week. Launch itself is `marketing/launch-playbook.md`
   (`/launch`): the gate, then the announcement.
4. **Answer what the engine asks.** Three report sections ask rather than
   tell, and all come from files you own (the third is **Actions**,
   above). `marketing/DATA-SHEET.md` holds
   the open questions only you can answer (a rate, a permission, whether an
   account exists) — type under **Answer:**; "don't know" is a real answer.
   The answer then moves to `facts.json` or its data file with a source and
   the question is marked ✅. `marketing/link-targets.md` holds the directory
   and entity-anchor listings (review platforms, LinkedIn company page,
   Crunchbase, Wikidata…) with a status each — claiming one needs a human
   with an email address, so a run only surfaces the next three; tick the
   row and it stops asking. `npm run ask` prints both, and the
   `.claude/settings.json` SessionStart hook runs it when a session opens so
   nobody starts work blind to what is blocked. Replace the sheet's example
   question with your first real one.

From here the rhythm is `marketing/runbook.md` (PLAYBOOK §9 keeps the traps behind it; it is the short
version): the daily and weekly runs do the machine half; `npm run actions`
tells you your half every run. When someone hands you a playbook, a
thread or a checklist, `/ingest-playbook` sorts it into the repo and
records what was refused, so it is never re-argued.
