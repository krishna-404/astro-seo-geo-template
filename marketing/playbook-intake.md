# Playbook intake — every outside playbook ingested, what was taken, what was refused

**Why this file exists.** Playbooks arrive as links, screenshots, PDFs and
pasted threads. Each is written for a different buyer, a different channel
and a different budget, and half of every one is marketing about
marketing. `/ingest-playbook` reads one, sorts every move into
*transfers* / *already covered* / *refused*, routes what transfers into the
file that owns it (page-guidelines, content-guidelines, runbook,
launch-playbook, ACTIONS, a skill step, a script check) and records the
sort here, so the same playbook is never re-argued and a later reader can
see where a rule came from. `channel-gaps.md` holds the quarterly
re-argument for off-site moves.

**The rule.** Nothing is adopted blindly. Every move passes four tests
before it lands anywhere (the /ingest-playbook § 3 gate): **evidence** (a
mechanism or a measured result, and whether the number is self-reported),
**policy** (Google's spam policies on site-reputation abuse, scaled content
and link spam; platform disclosure rules; this template's own guardrails),
**fit** (this stack, this buyer, this budget) and **works** (a mechanical
move is proven on this repo before it becomes a rule; a judgement move is
adopted as a dated trial on one page, measured four weeks later, and only
then written as a rule). A move is adopted only into a file with an owner
and, where it is a rule class ("every page must…"), a check (AGENTS rule
18). A move is refused with a reason. Nothing is adopted from memory of a
playbook; the source is fetched or pasted and read in full. Each transfer
below carries its status: **adopted** (how it was verified), **trial**
(what is measured, by when) or **refused**.

**Every entry carries a `Source:` line** — the URL where one exists, or
what was handed over and when (a paste, a screenshot, a file) and that it is
not committed. A reading with no way back to its source cannot be re-argued
or re-read when the source changes; `check-source-rules` fails an entry
without one. Files and screenshots are never committed (a third party's
document), so the line is the only record that they were the source.

Format, newest first:

```
## YYYY-MM-DD — <source title> (<author / site>, <url or "pasted">)
Source: <the URL> | pasted by the owner on <date>; author and URL not given | <screenshot | file `name`> from the owner on <date>, not committed
Kind: thread | article | PDF | screenshot | checklist | SOP
One line: what it argues.
Transfers → <file § section>: <the move, in our terms>
Already covered: <the move> → <where>
Refused: <the move> — <reason>
Open: <a question for the owner, added to DATA-SHEET as Q-…>
```

---

## 2026-12-30 — OriginKit, awesome-design-md, taste-skill 2.6 and Godly (named by the owner)

Source: named by the owner on 2026-12-30: "so our designs are always awesome". Read: <https://github.com/Leonxlnx/taste-skill> (MIT, version 2.6.0 of 2026-12-17: the skill, its changelog, and its studio, moments, craft, motion and compose references), <https://github.com/VoltAgent/awesome-design-md> (MIT; the README and the Stripe file; "awesomedesign.md" has no site of its own), <https://www.originkit.dev/> (its sections list, its licence, and the component index in <https://github.com/vellum-ai/originkit>) and <https://godly.design/> (home, hero, CTA, footer, tools, resources).
Kind: checklist (two repos, a component library, a gallery)
One line: what separates a page that is correct from one people remember, and where to look while designing it.
Evidence: taste-skill gives numbers measured on sixteen strong pages, a hundred award winners and later samples; the readings are its own and self-reported, so they advise here and fail nothing. The others are collections.
Policy: nothing at issue. No code, picture or brand value is copied.
Works: the rhythm report was run on this template and on a live site's build, where it named five neighbouring bands that read as one. The three scroll effects were run in Chromium at 1440 and 375, with motion on and reduced. The brand list and Godly's bands were read by the real sweep.
Transfers (adopted, mechanised) → `scripts/lib/rhythm.mjs`, `design:shoot`: height, words, largest type and share of picture per band, and what reads as one.
Transfers (adopted) → `.claude/skills/design-direction/craft.md`: a role for each band, how a photo, screen, chart and plan are finished, three scroll effects in CSS, the last look.
Transfers (adopted) → `scripts/lib/brands.mjs`, `design:refs`: 133 brands' looks by trade, for learning how a look holds together.
Transfers (adopted) → `scripts/lib/godly.mjs`, `design:refs`: Godly's screenshots of the hero, the CTA and the footer alone. Our old address, godly.website, now forwards to another site.
Already covered: taste-skill's first version, read on 2026-09-27 · a DESIGN.md → `marketing/design-brief.md` and the tokens · one held moment per page → `Film.astro` · no card trios, eyebrows, badges, glow, invented facts → `check:design`, AGENTS rule 1.
Refused: installing taste-skill: it brings its own kit, scripts and a hook that blocks the end of every turn, beside this repo's own process · its pinned stages, scrubs, 3D and "at least eight sections" (AGENTS rules 14 and 17; a band that serves no beat is cut) · dropping a brand's DESIGN.md in and building "a page that looks like this": that is someone else's site · OriginKit's code: React, and nearly all of it draws on a canvas or follows the cursor; its licence also bars passing components on, which a template does.
Open: none.

## 2026-12-30 — Design tools from a reel (author not given, pasted)

Source: pasted by the owner on 2026-12-30; the reel's own URL not given. Read in full or in the parts that matter: <https://github.com/heydamir/unslop> (CC BY 4.0), <https://github.com/pbakaus/impeccable> (Apache-2.0, v4.13.22), <https://github.com/nextlevelbuilder/ui-ux-pro-max-skill> (MIT), <https://github.com/rohitg00/awesome-claude-design> (MIT), and the npm packages of Atropos 2.0.2 and Vanta 0.5.24 (both MIT). Not read, because the sandbox could not reach them: <https://godly.website/>, atroposjs.com and vantajs.com. <https://www.futurepedia.io/resources/claude-website-library> was read in the owner's signed-in browser: the guide, the tips, and four of its 75 prompts in full (a restaurant, a dentist, a phone-answering product, a property company).
Kind: checklist
One line: tools and galleries for making an AI-built site look designed, and a starting prompt.
Evidence: opinion and pattern lists, except Impeccable, whose checks can be run. Run on this template's 17 pages and nine live sites on 2026-12-30.
Policy: nothing at issue. Nothing is copied from any of them.
Works: Impeccable found figure labels shown at 5px on a phone that every sweep here had passed. Each new `check:design` rule was proven red on a built page.
Transfers (adopted) → `scripts/design-scan.mjs`, `marketing/design-scan.json`, `design-direction` § 4: Impeccable's detector as a second opinion, pinned, telemetry off, never a gate.
Transfers (adopted, mechanised) → `check-design-smells.mjs`: "no three equal boxes" whatever the class, a box in a box, the side stripe, text too small to read · `Figure.astro`: figures scroll on a phone.
Transfers (adopted) → `scripts/design-refs.mjs`, `scripts/lib/looks.mjs`: UI UX Pro Max's named looks, cut to those this template can hold, so two themes really differ.
Transfers (adopted) → `design-direction`: the starting prompt as a short start that fills part of the interview; Atropos's tilt as a CSS recipe for one picture; the brand write-ups as reading.
Already covered: Unslop's list, read on 2026-12-23; the version of 2026-12-26 adds nothing we lack for these sites · responsive checks → `check:design` at 375 and 1440 · one accent, a real product image, no emoji icons, check on phone and desktop, list what still looks AI-made and fix it → the brief, `check:design`, `design:shoot` · Godly and awwwards → `design:refs`.
Refused: installing the Unslop, Impeccable or UI UX Pro Max skills or Impeccable's edit hook: each brings its own process and taste, against the one the owner approved · UI UX Pro Max's palettes and font pairs, because everyone who runs it gets the same ones · Atropos and Vanta as code: page JavaScript (AGENTS rule 17), and Vanta needs three.js, about 135 kB gzipped, and was last released in 2022 · "no gradients" as a blanket rule: the default scene is a drawn sky; gradient text and glows stay banned · Impeccable's own score: its `critique` is a model's opinion of a page, which the owner's approval of the shots already settles.
Transfers (adopted) → `marketing/prompts.md`, AGENTS § Content rules, README: a prompt to copy for each job, filled in by Claude when the ask is short, and a next prompt when the job is done. Our own words, for this repo's skills.
Transfers (adopted) → `design-direction` § 2b: the theme prompt. The four prompts share a shape: one idea taken from an object in the trade, a job for each colour, bands named as things, one signature move told from start to end, no invented facts.
Permission: the owner spoke to Futurepedia and cleared copying its text (2026-12-30). None was needed: its prompts are written for one loose HTML page, ours for this repo's skills and checks.
Refused: its fonts, colours and band order: everyone who pastes the prompt gets the same site · its one long page (a page per search ranks) and its scripts that pin the scroll (AGENTS rules 14 and 17) · sample ratings and market figures in the design (AGENTS rule 1).
Open: none.

## 2026-12-23 — AEO & GEO Audit Checklist (Track My Visibility, spreadsheet)

Source: a Google Sheet shared by the owner on 2026-12-23, link in the project notes. Licensed for internal use only, so none of its text is here: `scripts/site-checklist.json` says each item in our words and keeps only the row numbers.
Kind: checklist
One line: 250 rows across search basics, answer engines, AI assistants, local listings, monitoring and quick wins, with a prompt log.
Evidence: none given in the sheet. Rows that name a Google feature were checked against Google's own pages on 2026-12-23.
Policy: nothing at issue. Rating data about the company itself is refused as before.
Works: each new test fails on a broken fixture and passes the template's build; the live tests pass on a site in production.
Transfers (adopted) → `scripts/site-checklist.json`: every row has a test, a question or an action, or is refused with a reason; the runner fails if one is lost.
Transfers (adopted) → `scripts/lib/site-rules.mjs`, `smoke-live.mjs`, `page-audit.mjs`: the tests we did not have (CHECKLIST § 9).
Transfers (adopted) → `/terms`, `/sitemap`, the date on solution pages, local details on /contact, profiles in the footer: the gaps those tests found.
Transfers (adopted) → ACTIONS A-C01 to A-C07, `link-targets.md` (local listings), `ai-panel.md` (cited or named, place, wrong facts, share).
Already covered: titles, descriptions, canonicals, robots, redirects, alt text, contrast, headings, sources, link rot → `check-invariants` and the rest of verify · author and company data → BaseLayout · the prompt panel, competitor watch and weekly numbers → `runbook.md`.
Refused: a fixed word count (Google says it has none; depth is judged) · related keywords for their own sake (natural wording is judged) · FID (INP replaced it in March 2024, <https://web.dev/blog/inp-cwv-launch>) · FAQ data for a richer result (ended 7 May 2026, <https://searchengineland.com/google-to-no-longer-support-faq-rich-results-476957>) · llms.txt as a Google signal (Google ignores it, <https://developers.google.com/search/docs/appearance/ai-features>; it stays for the assistants that read it) · a new date on an unchanged page (<https://developers.google.com/search/docs/fundamentals/creating-helpful-content>) · 410, HowTo data, WordPress, paging links, questions and chat on a Google profile, US-only directories: reasons in the list's `refused`.

## 2026-12-23 — "Un-slop" an AI-built interface (author not given, pasted)

Source: pasted by the owner on 2026-12-23; author and URL not given. Read from its links: <https://github.com/erkamyaman/unslop-anything> (MIT) and <https://github.com/heydamir/unslop> (CC BY 4.0). Not read, because the sandbox could not reach them: the paralect.com deslopify-ui page and the articles on ainativeoperators.ai, uxdesign.cc and memorisely.com. Its Reddit and YouTube links were not opened.
Kind: checklist
One line: AI-built screens share a look; name the tells, fix them in order, and write the design down so the next page keeps to it.
Evidence: opinion and pattern lists, no measurements. The tells match this repo's own list from September, which is independent support and not proof.
Policy: nothing at issue.
Works: the template's pages were rebuilt to it and pass `check:design`, `check:contrast` and `check:a11y`.
Transfers (adopted) → `design-direction` § 3–4 and `design-brief.md § 9`: refuse the *tasteful default* too (white cards, grey borders, one blue accent), because swapping purple for it only changes which template you look like · cards inside cards, the side stripe, dots beside labels, stat tiles nobody measured · delete before you rearrange · "cover the logo" as the test for a theme · failed, empty and loading are three states · product screens: thumb-reach navigation, long forms in steps.
Transfers (adopted) → `design-direction` § 2b, `scripts/design-images.mjs`: show the prompt and ask before every paid picture; agree the direction before the change.
Transfers (adopted) → `VOICE-GUIDE.md`: no "Oops! Something went wrong"; say what happened and what to do.
Already covered: a written design system (DESIGN.md) → `design-brief.md` and the tokens in `global.css` · no gradients on text, emoji icons, eyebrow spam or triplet cards → `check:design` · one filled button per screen, 44px targets → AGENTS rule 2, the brief.
Refused: installing the skills or their hook — third-party instructions and code in a repo whose own checks cover the same ground; read, not run · Tailwind values — no Tailwind here (CHECKLIST § 11) · swapping in Geist, Satoshi or Plus Jakarta Sans — the next default, so a site needs its own reason.
Open: the 21 tells in deslopify-ui are unread; paste them to have them sorted.

## 2026-09-28 — awwwards Elements ("Are we picking up inspirations from these websites?" — the owner's screenshots of awwwards.com/sites/mind-robotics and two /elements/ pages: a membership-benefits panel, a services panel)

Source: <https://www.awwwards.com/elements/> and <https://www.awwwards.com/sites/mind-robotics>; the owner's three screenshots (2026-09-28), not committed.
Kind: screenshot (three) + the awwwards Elements gallery fetched and read on 2026-09-28 (`/elements/`, `/elements/hero_image/`, `/elements/services/`, twelve band pages).
One line: awwwards Elements is the same award-tier work cut by band — hero, header, about, pricing, FAQ, stats, team, CTA, contact, footer — which is the grain a site from this template is designed at, and the sweep was reading only whole sites.
Evidence: 47 categories published as the page's own filter links; each card carries its maker, the live page it was cut from and an `/inspiration/<slug>` page — no second request, no login, a plain fetch answers 200. One trap measured: `/elements/<word>/` for a word awwwards has no category for (`services` is one) answers 200 with a full grid that is a TEXT SEARCH — the filter links carry `text=<word>` instead of `category=<word>`.
Policy: the public listing only, nothing stored but titles, tags and URLs; the live pages are opened and read, never scraped or copied (AGENTS rule 6: composition, type and rhythm are borrowed, never the code).
Fit: the whole-site tables give the register; a band table gives the composition of one band — the About page, the pricing table, the FAQ — on its own, which the whole-site lists never show. Zero JS to borrow from: every element is re-expressed in the template's mechanisms or left.
Works: `npm run design:refs -- --category business-corporate` on 2026-09-28 read 120 elements across 12/12 bands, every one recognised as a category; the same run with `--elements services,definitely-not-a-band` printed the text-search line for both and labelled both tables **text search** in the sheet.
Transfers (adopted, mechanised) → `scripts/design-refs.mjs` (one Elements table per band, default bands `hero_image,header,menu,about_us,pricing_page,FAQ,stats,team,CTA,contact,footer,blog`; `--elements a,b,c` overrides, `--elements none` skips; the mode per band read from the page's filter links) · `scripts/lib/awwwards.mjs` + its test (the parsers, the category list, the text-search guard) · `.claude/skills/design-direction` § 1 (the bullet: read per band, when that band is decided) and § 3 (a band decision is made with its table open, source `elements:<band>`) · `marketing/design-brief.md` § 1 source list · README glossary, `marketing/README.md`, SETUP Phase 1, `/new-site` phase 7, AGENTS rule 6, ACTIONS A-Q04, CHECKLIST §8, CHANGELOG.
Already covered: the whole-site entries and the Sites of the Day (the sweep of 2026-09-27); the "highlights" carousel on a `/sites/<slug>` page — the skill already says open the live site, not the thumbnails.
Refused: `services` as a default band — awwwards has no such category, so a default that named it would file a text search under a category name every quarter; a session that wants it passes `--elements` and reads the label. Reading the element videos — a `.mp4` per card is what the live page shows better.
Open: none — the band list is the template's bands; a site with a band not in it (a product grid, a gallery) adds the slug to its own `--elements`.

## 2026-09-27 — The design intake: a playbook, two agent skills, five component libraries, eleven resources (pasted by the owner)

Kind: checklist (the pasted design playbook) + two repos read from source (scroll-craft, taste-skill) + a list of component libraries and design resources, each fetched and read on 2026-09-27.
One line: the owner wants the template to produce sites of awwwards taste — unique, designed, prize-worthy — and to look at the best sites before every new site. Everything below was sorted against the template's constraints: no client JS outside /search, CSS-only motion, AA measured, no Tailwind, self-hosted fonts, no runtime for a look.

### The pasted design playbook ("Consistent design → write a DESIGN.md first …")
Source: pasted by the owner on 2026-09-27; no URL given; not committed.
Evidence: each line is a mechanism (a token system, a state per control, no overflow) with a measurable result; none needs trust.
Transfers (adopted) → `.claude/skills/design-direction` § 3.9 (every button, card and input of a kind looks alike — the design language table now names the four button states and the form states) · `global.css` (`--radius-sm` so controls, panels and cards share one radius scale; `--ease-out`, `--dur-hover`, `--dur-press`; `.btn:disabled` as a measured colour pair; `::selection` and `accent-color` in the brand; the card lift gated to `(hover: hover) and (pointer: fine)`) · `ContactForm.astro` (errors inline, CSS-only by `:user-invalid`, so they show where they happen and only after the field is touched) · `Header.astro` (a phone menu as native `<details>`, animated inside the motion query — this REVERSES the Sep 2026 decision that three links did not earn a menu: a destination only reachable from the footer is, on a phone, not reachable) · `scripts/check-design-smells.mjs` ("no sideways scrolling, nothing spilling off the screen, layout intact when the text is enlarged, buttons big enough to tap" — measured at 375 and 1440, in verify and CI).
Already covered: "write a DESIGN.md first" → `marketing/design-brief.md` (it IS the DESIGN.md; every colour, step, gutter and radius is a token in `global.css`); "restrained palette, clear type hierarchy" → the token set and the fluid steps; "readable on dark and light" → the contrast sweep over `.band--ink`; "transitions on modals, dropdowns and tab switches" → the FAQ and the phone menu use `::details-content`; the site ships no modal or tab by decision (no JS); "a proper 404" → `src/pages/404.astro`; "an empty state" → the blog index's `.blog__empty`.
Refused: a loading state — a static site loads nothing after paint except /search, which already carries its JS-off notice; "submitting / failure messages" as page states — submitting is a navigation and success is `/contact/thanks`; delivery failure is logged at the edge (worker/index.ts) because the visitor is not its audience.

### scroll-craft (github.com/nateherkai/scroll-craft, MIT, v0.3 — SKILL.md and references/{taste,uniqueness,feel,hero-depth,verify}.md read in full)
Source: <https://github.com/nateherkai/scroll-craft>
Evidence: a working process with a verification harness; its design rules agree with Refactoring UI and the standing list; its uniqueness claim is a gate, not a number.
Policy/fit: the ENGINE fails — scrollcraft.js pins acts, scrubs video by scroll and drives GSAP-class timelines; the template allows no page-level JS and refuses scroll-jacking (AGENTS rule 17, design-brief § 9). The PROCESS transfers whole.
Transfers (adopted) → `.claude/skills/design-direction` § 0 (the interview: three words + three non-web references, the journey, calm/intense, the one moment, the signature-move seed, distance from premium-minimal, assets, off-limits — asked with AskUserQuestion, recorded verbatim, "self-authored under delegation" when delegated) · § 2 (the journey: four to seven beats, the feeling curve written before the bands, ONE peak that gets the best asset, silence before it and the most room, an ending that resolves, the tell-someone test) · § 3.10 (one bespoke signature move, re-expressed in the CSS mechanisms the template allows: `view()`/`scroll()` timelines, `clip-path`, `@property`, `::details-content`) · § 3.11 (the fingerprint gate: differ from the template default on ≥4 of 6 dimensions) · § 4 (`npm run design:shoot`: the contact sheet — six frames along the scroll, read cold, one word per frame against the curve; the feel check; the squint test; a real phone) · `marketing/design-brief.md` § 0, § 11, § 12.
Transfers (adopted, mechanised) → `scripts/check-design-smells.mjs`: the taste floor's measurable half — `transition: all`, gradient text, glass outside the header, emoji as icons, eyebrow density (≤ one per three sections), section-number labels, identical card rows, pure black; `scripts/check-source-rules.mjs`: `transition: all` and lone `vh` heights at the source rung. Proven red on 2026-09-27 (a gradient h1, a frosted panel, a "01 / 06" eyebrow, `transition: all` injected into the built homepage → four findings; `transition: all 200ms; min-height: 50vh` injected into Faq.astro → two source failures) and restored.
Already covered: "photographic worlds, not clay dioramas" → design-brief § 8 (no stock, no generated people) and the proof-in-the-hero rule; "real numbers only, no invented statistics" → AGENTS rule 1; "no text baked into images" → Figure.astro draws figures as inline SVG; contrast per line on the composited page → `check-contrast` (it composites translucent ancestors); "em dashes in visible text" → `voice.json` owns punctuation tells; the repo's own voice uses the em dash on purpose, so the ban is refused as a rule and left to the voice layer.
Refused: the engine (scrollcraft.js/.css), scrubbed video, pinned acts, the eight grammars as written (four survive as layout motifs: typographic poster, chaptered, split stage, gallery — long-scroll, live surface, continuous world and rhythmic cutlist need pinning or a product runtime); Kie.ai asset generation — generated imagery is the smell the brief refuses, and a photograph of the real work is the asset; "at least four device families, never the same twice in a row" — the template has bands, not devices; the mechanism survives as "no two adjacent bands alike" (mechanised).

### taste-skill (github.com/Leonxlnx/taste-skill — skills/taste-skill and skills/redesign-skill SKILL.md read in full)
Source: <https://github.com/Leonxlnx/taste-skill>
Evidence: a 62-item pre-flight and an audit checklist; mechanisms throughout, no measurements claimed. Written for React + Tailwind + GSAP.
Transfers (adopted) → `.claude/skills/design-direction` § 3.2 (two families, emphasis from the same family, Inter/system as a choice that needs a reason), § 3.3 (one accent, restrained saturation, no pure black, the two default palettes — purple glow, cream-and-brass — refused unless the brand's own), § 3.4 (the hero holds ≤4 text elements, h1 ≤2 lines, lede ≤20 words, first CTA inside the fold), § 3.5 (motion motivated in one sentence, transform/opacity/clip-path only, ease-out, <300 ms, hover gated to a real pointer), § 4's smell pass by eye (badge pill, version label, scroll cue, marquee, "trusted by" with no customers, filler verbs) · `scripts/check-design-smells.mjs` (eyebrow count ≤ ⌈sections/3⌉, no three identical cards, the hero fold at 375×667, 200% text at desktop, touch targets) · the redesign audit's order of work (font, palette, states, layout, components, empty/error states, polish) → § 4's prove-it order.
Already covered: dark mode → CHECKLIST § 8 (not included, on purpose); WCAG AA → the sweep; reduced motion → AGENTS rule 14; "no hand-rolled SVG icons" → the icon policy is none or one inlined set (Header's chevron is two borders, not an icon); `min-h-[100dvh]` never `h-screen` → AGENTS rule 13 (now a source rule); real copy, real names → AGENTS rule 1 and `voice.json`.
Refused: the three dials (variance, motion, density) — the brief's § 0 and § 2 decide these in words the owner can read; the em-dash ban as a page rule — the voice layer's call; GSAP skeletons, `'use client'` leaf components, Tailwind class defaults, Motion `useScroll` — no runtime; "logo wall under the hero" as a pattern — only with real customers, which is a content rule already; "picsum placeholders" — a placeholder image is a TODO, never shipped.

### The five component libraries (uselayouts.com; originkit.dev; atelier-ui.com; pixel-perfect.space; ui.soralabs.studio/catalog; cuedesign.space) and obsidianui.dev
Source: <https://uselayouts.com> · <http://originkit.dev> · <http://atelier-ui.com> (<http://github.com/whatisjery>) · <http://pixel-perfect.space> · <http://ui.soralabs.studio/catalog> · <http://cuedesign.space> · <http://obsidianui.dev> — the owner's pasted list, 2026-09-27.
Evidence: all read on 2026-09-27. Every one ships React + Tailwind with Framer Motion, GSAP, canvas or WebGL (Atelier adds React Three Fiber; Sora Labs and Obsidian GSAP/canvas); Cue is a paid membership ($99–249) curating patterns from awwwards-tier sites.
Transfers (adopted) → `.claude/skills/design-direction` § 1 "Component and section libraries — composition sources, never code": read for what a section, a navigation or a reveal can be; each pattern is re-expressed in the template's CSS mechanisms or admired and left. Cue's free tier is enough to read; nothing paid.
Refused: installing any of them, pasting any of them — outside the stack (AGENTS rule 17; CHECKLIST § 8 "No Tailwind, on purpose"); Atelier's WebGL layer as a reference at all.

### The resources list (reelfolio.io, obsidianui.dev, designeer.xyz, inspora.design, backgrounds.supply, fontshare.com, hugeicons.com, modulify.ai/templates, wedoflow.com, landdding.com, motionin.design)
Source: <http://reelfolio.io> · <http://obsidianui.dev> · <http://designeer.xyz> · <http://inspora.design> · <http://backgrounds.supply> · <http://fontshare.com> · <http://hugeicons.com> · <https://modulify.ai/templates> · <https://wedoflow.com> · <https://landdding.com> · <https://motionin.design> — the owner's pasted list, 2026-09-27.
Transfers (adopted) → `scripts/design-refs.mjs` (Landdding, Inspora and Designeer join the gallery list with reachability checked each sweep; Designeer as a directory for finding the next gallery, never a reference) · `.claude/skills/design-direction` § 1 (Fontshare as a font source — self-hosted woff2 only, licence read per family, never its CDN; Hugeicons as an icon-set candidate with its free/paid split read first; backgrounds.supply as gradient and pattern ideas reproduced as CSS tokens and measured behind text; motionin.design as a motion-pattern source, each pattern re-expressed or refused).
Refused: reelfolio.io (a paid showreel-video tool — not a website resource); modulify.ai and wedoflow.com (AI-generated and Webflow template packs — a template pack is the look this skill exists to escape, and a paid one); backgrounds.supply as image files (a PNG background is bytes and an unmeasured surface).

### "Before starting a new website the repo should look for inspiration" (the owner's ask, in their words)
Source: the owner, in the session on 2026-09-27; no outside source.
Transfers (adopted, mechanised) → `scripts/design-refs.mjs` (`npm run design:refs -- --category <slug>`: the category's current awwwards entries and the latest Sites of the Day with their live URLs and tags, the tags split into register and tech, the galleries' reachability; writes `marketing/design-refs.md`, generated) · `.claude/skills/design-direction` § 1 runs it first · `SETUP.md` Phase 1 and `/new-site` phase 7 name it · `ACTIONS.md` A-Q04 (`entries:marketing/design-refs.md:92` — the sweep is re-run every quarter or `npm run actions` goes red) · `runbook.md` quarterly row.
Already covered: `/landscape` § 4 reads the category's awwwards entries into landscape.md § 6 — it keeps doing so; the sweep is the dated, machine-read half it hands to design.
Open: none — the category slug is a per-site value; `/design-direction` § 1 lists the valid ones and the owner picks in the session.

## 2026-09-27 — Twelve playbooks, one ingest

### Atomik Growth Launch Playbook (PDF summary, @SG, Sep 24 2026)
Source: file `Atomik_Growth_Launch_Playbook.pdf` supplied by the owner on 2026-09-27 (11 pages); a third party's document, not committed; no public URL given.
Kind: PDF (11 pages, a teardown of 14 Atomik blog posts).
One line: a launch is a two-hour window where the algorithm judges velocity; fill it on purpose with a category reframe, a picked day, tiered amplifiers, custom copy, a war room and a second wave.
Transfers → `launch-playbook.md` § 1–5: the T-14…T+30 timeline, the first-hour minute table, the tiers built from the founder's own network, the promo kit per backer, press first then post, one KPI, fix the landing page before pointing anything at it, receipts over endorsements, the second wave at +6h, clipping only from long-form that exists, the day-30 breakdown as the first case-study post.
Transfers → `ACTIONS.md` A-L14 (run the announcement, date and KPI recorded).
Already covered: "lead with proof, no 'revolutionary'" → `voice.json` bans; "views are a vanity metric" → the funnel ladder (STRATEGY § 5).
Refused: the rented network (300 coordinated accounts, 10,000 clip pages) — not owned, not needed for the choreography; comment-seeding with prepared takes and agency-written investor posts without disclosure — astroturf; "guaranteed views" — the vendor's own terms disclaim it; the "compounding attention" claim — asserted, not shown.
Open: which one KPI the owner would pay for (enquiries, demos, sign-ups) → `STRATEGY.md § 8` at launch, asked in `/launch`.

### "The D*ath Of The Influencer: Trust = MicroAuthority" (@WizOfEcom, Mogul Media, x.com/wizofecom/status/2103156728267182470 — read in full from the owner's paste on 2026-09-27; the link returns 402 to a fetcher)
Source: <https://x.com/wizofecom/status/2103156728267182470> (402 to a fetcher; the owner pasted the full text on 2026-09-27).
Kind: article (eight sections).
One line: trust replaced attention; founder-led content converts when it is written for a buyer's objections and carries a message, an enemy and a belonging, and each of its three layers is measured on its own signal.
Evidence: one operator's account (165k followers, 60+ client accounts) and two of their own posts (984k views / 2,276 saves against 156k views / 4,833 saves). Self-reported, no control; the mechanism (only a buyer has objections; a save is a return intent) is sound and costs nothing to run as a trial.
Transfers (adopted, mechanism-level) → `content-guidelines.md` § 3 (write for objections; the outcome, what they suspect, decisions and what they cost; the five objections from sales calls are the next five posts; message / enemy / belonging), § 6 (three jobs and the signal each is measured on: top on qualified views, profile visits and ICP follows; middle on saves, DMs and who engages; bottom on clicks, applications and booked calls — lowest engagement by design).
Transfers (trial) → `runbook.md` M7 (the 20-post audit: label top/middle/bottom, count, check who followed last month) and the narrative test (six to eight pieces per message-enemy-belonging until one is an anomaly, then build on it) — measured on saves and replies, not views, reviewed at the first quarterly channel-gaps pass.
Transfers → `.claude/skills/onboard-marketing` step 3 (the thesis as message + enemy + belonging); `.claude/skills/interview` (objections asked for by name).
Already covered: "who followed you, not how many" → the ICP social sweep and the country split; "where this breaks" (mass reach, an offer that does not close, wanting to be known, 30-day results) → `launch-playbook.md` § 6.
Refused: the "$3 to $5 per follower" figure and the follower-value curve — one account's estimate, never a number this site states; the closing offers (a guided programme, an agency retainer).

### "The AI SEO Playbook" (@SEOKeval, x.com/SEOKeval/status/2102044017936465937 — read from the owner's screenshots on 2026-09-27; the link returns 402 to a fetcher)
Source: <https://x.com/SEOKeval/status/2102044017936465937> (402 to a fetcher; read from the owner's screenshots, 2026-09-27, not committed).
Kind: article (four steps).
One line: AI has no opinions, only sources; the author analysed what AI Overviews cited for "best toothpaste for plaque removal" (best-listicles, top 5–7 items, dental blogs), wrote ten listicle variations with their brand at #1, paid ten DR30+ dental blogs $100–200 each to publish one variation apiece, waited three weeks for indexing, and reports the brand recommended #1 in AI Overviews, AI Mode and ChatGPT.
Evidence: one self-reported case, one query, no control, no duration stated beyond "under 30 days".
Policy: fails. Paid placements without disclosure are sponsored content Google's site-reputation-abuse policy targets and most jurisdictions' advertising rules require labelling; ten near-duplicate listicles are the scaled-content pattern; a "consensus" manufactured by the brand is the fabricated-proof class VOICE-GUIDE § 5 forbids. An assistant that learns the trick delists the sources, and the brand with them.
Transfers (adopted) → `marketing/ai-panel.md` § What the run does with the answers: for every prompt, record the PROFILE of the cited sources (format, depth, publisher type), because a recommendation is assembled from sources and the profile says where to earn a place; `runbook.md` W11 (outreach targets are the publishers of the type the panel shows being cited, pitched with a real page, disclosed if anything is paid); `page-guidelines.md` § 4 (a "best" roundup of our own, modelled on the cited structure, with a #1 we can defend and the rivals named honestly).
Refused: paying blogs to publish brand-first listicles; ten variations of one page; placing the brand at #1 in copy the brand wrote and did not disclose.

### GSC → BOFU → checklist loop (pasted by the owner; author not given — attributed to a practitioner serving "7–9 figure tech companies")
Source: pasted by the owner on 2026-09-27; author and URL not given.
Kind: thread (eleven steps).
Evidence: the mechanism is Search Console's own data plus a checklist; nothing to take on trust. Adopted as code and proven on this repo (the `bofu` block ran against synthetic rows; the audit against the template's pages).
One line: export Search Console by position, find the bottom-of-funnel queries at 4–20, work the AI-search checklist on the easiest page, check daily.
Transfers → `src/data/intent.json → bofu` shapes and `scripts/lib/intent.mjs § playbookBlocks` (`searchConsole.bofu`, printed by `npm run insights`); `runbook.md` § The BOFU loop; content-cadence step 2g.
Already covered: "positions 4–20 are the shortlist" → `nearPageOne`; "leads only from positions 1–5" → the funnel ladder rung 2.
Refused: giving the sheet to a chat model by hand — the pull is scripted; the "download link in the first comment" — the checklist itself is the next entry.

### AI Search Checklist (Contact, pasted checklist: on-page, differentiation, copy, craft, freshness, query fan-out A–H)
Source: pasted by the owner on 2026-09-27; the checklist names Contact.so (<http://contact.so>) as its author; no URL given.
Kind: checklist (81 items).
Evidence: a vendor's checklist; each item is a mechanism (extractability, freshness, coverage of sub-queries) consistent with the one controlled GEO study the site already cites (Aggarwal et al., KDD 2024). Adopted as an informational scorer, never a build gate, and proven on this repo (`--min 90` goes red on the sample pages).
Transfers → `page-guidelines.md` § 1 (the six groups and the fan-out table) and `scripts/page-audit.mjs` (`npm run audit:pages`, twenty checks, first fix named, `--min` as a draft gate).
Transfers → `content-guidelines.md` § 1 (BLUF, islands, extractable passages, semantic triples, entity-rich, short sentences).
Already covered: `tldr`, FAQ from one array, sources, author `sameAs`, lead figure → the schemas and invariants.
Refused: "an embedded YouTube video is present" as a per-page requirement — video only where one exists (no video, no VideoObject — there is nothing to score); "updated within the last 30 days" as a universal bar — 30 for pages whose facts move, 90 elsewhere, and never a date bump without a change.

### About Us page, the 8-point post and the Contact.so SOP (pasted)
Source: pasted by the owner on 2026-09-27; the SOP names Contact.so (<http://contact.so>) as its author; the post's author not given; no URL.
Kind: SOP.
One line: the About page is the entity source document for the knowledge graph and the assistants: eight sections, a Key Facts table as HTML, third person, no em dashes, competitors named, schema validated.
Transfers → `page-guidelines.md` § 3 in full; `ACTIONS.md` A-L13 (built, facts approved in writing) and A-Q03 (reconfirmed quarterly); `.claude/skills/new-site` phase 10 (the About page built to the spec); `src/pages/about.astro` stays the template's demo until a site fills it.
Already covered: Organization / Person / BreadcrumbList / FAQPage from one source → BaseLayout and `faqSchema.ts`; "no self-written aggregateRating" → CHECKLIST § 11; the Key Facts numbers from `facts.json` → AGENTS rule 1.
Refused: "ignore llms.txt" as advice to remove it — it is generated for free and kept, but the About page is the surface the assistants read (page-guidelines § 3 says so); the calendly plug.

### "Optimized title/H1, key takeaways, structured formats, freshness, FAQs" (pasted, five bullets)
Source: pasted by the owner on 2026-09-27; author and URL not given.
Already covered: all five → `page-guidelines.md` § 1.

### "Easiest SEO keyword optimization" (pasted: Pages by impressions → Queries → position near 1 → add the missing query)
Source: pasted by the owner on 2026-09-27; author and URL not given.
Transfers → `scripts/lib/intent.mjs § playbookBlocks` (`searchConsole.quickWins`: page × query at position ≤5 whose phrase the page's source does not say, via `scripts/lib/pageText.mjs`); `runbook.md` § The quick-win loop; content-cadence step 2f.

### Free backlinks from Google properties (@hridoyreh thread, screenshot: Chrome Web Store, Google Docs, Google Sites, Search Console Community, "SEO Wins")
Source: a thread by @hridoyreh on x.com; the owner's screenshot, 2026-09-27; URL not given; not committed.
Kind: thread.
Transfers → `link-targets.md` row: a Chrome Web Store listing, only if the site ships a real extension (added as a `skip` row with the condition).
Refused: publishing Google Docs and Google Sites pages to link to the site — nofollowed, thin, and the pattern scaled-content policy names; posting a staged question in the Search Console Community "as if you know nothing" — deceptive, and the community is not a link source; the paid "SEO Wins" database — a product plug.

### "Marketing engineering: before/after static ads" (pasted)
Source: pasted by the owner on 2026-09-27; author and URL not given.
Kind: thread.
One line: scrape Reddit pain points, generate before/after ad creatives, bulk-upload to Facebook ads, prune losers, let winners seed the next round.
Transfers → `.claude/skills/write-content` ICP social sweep (already harvests pain points in the ICP's words; noted that a "before / after" pair is a valid post shape for the top layer).
Refused: the paid-ads pipeline, the Postgres store and the image generation — outside this site's stack and strategy (no paid acquisition in the template; AGENTS rules 3–4 gate and measure every vendor). Re-argue in `channel-gaps.md` if the strategy adds paid.

### "How we generated millions of organic clicks with programmatic SEO" (pasted, eleven patterns)
Source: pasted by the owner on 2026-09-27; author and URL not given.
Transfers → `page-guidelines.md` § 4 (the eleven patterns with the line an assistant lifts); `.claude/skills/keyword-map` § 1 (pattern candidates in the backlog with the data each needs); `runbook.md` W4.
Already covered: "built only from real data" → AGENTS § Content (programmatic pages, `sources` min 1); glossary as the linking layer → site-blueprint § 3.
Refused: the revenue and citation claims as evidence — self-reported; the "5-person team out-ranks 10x headcount" framing — not a move.

### AEO research list (pasted, eight arrows: reading GSC + product analytics, what ChatGPT searches on Bing, modelling Gemini/Claude questions, who is cited, the sources behind citations, the gap, fixing pages, which page types get picked)
Source: pasted by the owner on 2026-09-27; author and URL not given.
Transfers → `runbook.md` W10 and `ai-panel.md` (the panel records who is cited and the sources behind the citation; a cited listicle or thread becomes a link-target row); the Bing block in `npm run insights` covers "what ChatGPT searches on Bing".
Already covered: the funnel and its levers (`npm run aeo`), the Generative AI export.

### Seven AI agents for AEO (pasted: competitor page scoring, keep/change per element, question-to-page match, citation chance per URL, buyer-sort of search terms, internal link map, 20 yes/no checks on drafts)
Source: pasted by the owner on 2026-09-27; author and URL not given.
Transfers → `scripts/page-audit.mjs` (citation chance per URL with the first fix; twenty checks; `--min` as the draft gate); `intent.json → bofu` (the buyer-sort); `page-guidelines.md` § 5 (the link map with an honest reason per link); `runbook.md` § The BOFU loop (score the competitor pages above ours on answer, depth, proof, freshness before touching ours).
Refused: nothing; the seven are shapes, not claims.

### "8 internal linking hacks" (Borja, distribb.io, pasted)
Source: pasted by the owner on 2026-09-27; by Borja of Distribb, the post links <https://distribb.io/>; the post's own URL not given.
Transfers → `page-guidelines.md` § 5 (the eight steps, the link shape, the per-link record, the four-week check); `runbook.md` W7 and § The page-two push; `.claude/skills/write-content` § 4.
Already covered: anchor discipline, no orphans, no identical anchor to two targets → `check-link-graph`; "from an indexed page" → site-blueprint § 3.
Refused: the Distribb product links.

### Prompting Claude Fable 5.1 (Anthropic docs, fetched 2026-09-27)
Source: <https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-fable-5-1> (fetched 2026-09-27).
Transfers → `content-guidelines.md` § 0 and `src/data/voice.json → prompt` (the standing line "Remove all mannered prose." and the definition of mannered prose); `.claude/skills/content-cadence` (finish the whole task: never end a run describing what it would do next); every content-producing skill carries the line.
Already covered: batching tool calls, progress updates — harness behaviour, not repo rules.

### "Perfectly optimized page for AI search" (Nectiv infographic, screenshot)
Source: an infographic by Nectiv; the owner's screenshot, 2026-09-27; URL not given; not committed.
Transfers → `page-guidelines.md` § 1 (title/meta/URL/robots row; one page one intent; answer first; fan-out coverage; tables and bullets; a number to quote; question in answer out; say what nobody else can; schema twice; author; freshness). Illustrative content noted as illustrative.
Already covered: the machine-readable half → BaseLayout's JSON-LD, the invariants.

### Monthly agency scope (pasted, "what you get each month")
Source: pasted by the owner on 2026-09-27; the agency not named; no URL.
Transfers → `runbook.md` § What the engine delivers in a month (the scope as a visible bar); W11 (directory submissions and up to five outreach pitches a month, proposed by the run, sent by a human); the "social posts for every article" rule → `content-guidelines.md` § 6 and `social-queue.md`; "prices, features and claims kept accurate right after you ship" → `runbook.md` § The accuracy check after a ship.
Already covered: keyword map, indexing checks, AEO tracking, weekly report.
Refused: "up to 12 articles" as a quota — no volume cap and no volume target here; the fuel rule decides.
