# What a finished site has

Written by `npm run checklist -- --update` from `scripts/site-checklist.json`. Edit that file, not this one.

A test runs in `npm run verify`, in the page audit or against the live site. Claude reads each page that is new or changed before it ships. The rest is yours, in `ACTIONS.md`.

## Foundations

| What | What checks it |
|---|---|
| About, contact, privacy and terms pages, linked from the footer | Test: `site-rules.mjs` |
| Privacy, terms and every other legal page in English only | Test: `site-rules.mjs` |
| Two ways to get in touch | Test: `site-rules.mjs` |
| A favicon search engines can show | Test: `smoke-live.mjs` |
| Crawlers can reach every page | Test: `check-invariants.mjs`, `smoke-live.mjs` |
| The XML sitemap lists live, indexable pages only | Test: `check-invariants.mjs`, `smoke-live.mjs` |
| A sitemap page for people | Test: `site-rules.mjs` |
| Pages are compressed, cached at the edge and answered fast | Test: `smoke-live.mjs` |
| Images are light, sized and described | Test: `site-rules.mjs`, `check-invariants.mjs` |
| Pages work on a phone | Test: `check-design-smells.mjs` |
| One secure address | Test: `site-rules.mjs`, `smoke-live.mjs` |
| Each page names its own address | Test: `check-invariants.mjs` |
| Every page is linked and no link is dead | Test: `site-rules.mjs`, `check-invariants.mjs`, `check-link-graph.mjs` |
| Short, readable addresses | Test: `site-rules.mjs` |
| Moved pages redirect and unknown ones answer 404 | Test: `smoke-live.mjs` |
| No two pages share a title, a description or a body | Test: `check-invariants.mjs`, `site-rules.mjs` |
| Titles and descriptions fit a search result | Test: `check-invariants.mjs` |
| Thank-you, search, cart and account pages stay out of search | Test: `site-rules.mjs` |
| No thin tag, category or date archives | Test: `site-rules.mjs` |
| Links to other sites still work | Test: `linkrot.yml` |
| Google Search Console, with the sitemap submitted | You: A-L08 |
| Bing Webmaster Tools | You: A-L05 |
| Visits and enquiries are measured | You: A-L06 |
| No page ships with a placeholder on it | Test: `site-rules.mjs` |
| Every button that starts an enquiry is measured | Test: `check-invariants.mjs` |
| The owner has approved the terms | You: A-C01 |

## Page data

| What | What checks it |
|---|---|
| Articles name their author, a real person | Test: `page-audit.mjs`, `check-source-rules.mjs` |
| Company data is complete and matches the pages | Test: `check-invariants.mjs`, `site-rules.mjs` |
| Pricing and solution pages say what is sold | Test: `site-rules.mjs` |
| Breadcrumbs, shown and in the data | Test: `site-rules.mjs`, `check-invariants.mjs` |
| No rating markup about ourselves | Test: `site-rules.mjs` |
| Videos carry their data | Test: `site-rules.mjs` |
| All page data is valid | Test: `check-invariants.mjs` |
| Page data re-checked in Google's own test | You: A-Q02 |
| A complete social card for every page | Test: `site-rules.mjs`, `check-invariants.mjs` |

## Writing

| What | What checks it |
|---|---|
| The answer comes first, in a short summary | Test: `page-audit.mjs` |
| Questions people ask, answered on the page | Test: `page-audit.mjs` |
| Headings are the questions people type | Test: `page-audit.mjs` |
| Short paragraphs, short sentences, plain words | Test: `page-audit.mjs` |
| One main heading, sound structure, usable with a screen reader | Test: `check-invariants.mjs`, `check-a11y.mjs` |
| Long pages have a contents list | Test: `page-audit.mjs` |
| Tables and lists where they help | Test: `page-audit.mjs` |
| Two or more named, linked sources | Test: `page-audit.mjs` |
| Every page shows when it was updated | Test: `site-rules.mjs`, `page-audit.mjs` |
| Pages are re-read on a clock | Test: `page-audit.mjs` |
| No filler or stock phrases | Test: `check-voice.mjs` |
| Space, contrast and hierarchy hold up | Test: `check-design-smells.mjs`, `check-contrast.mjs` |
| Terms are defined in a glossary | Test: `check-invariants.mjs` |
| The opening answers the question | Claude reads: Read only the first 150 words. Do they answer the question in the title, in the words a searcher would type, without a run-up? |
| One page, one search | Claude reads: Can you name the one search this page should win, and does no other page here answer it better? |
| Natural wording | Claude reads: Does it use the words an expert would use anyway, with no phrase repeated for search engines? |
| Quotable definitions | Claude reads: Is each term defined the first time in one or two sentences that make sense when quoted alone? |
| Enough depth, no padding | Claude reads: Could the reader act on this without opening another result? Is there a section that could go without loss? |
| Something to do next | Claude reads: Is the reader's problem named, and do they leave knowing the next step? Are sequences numbered? |
| Neutral tone | Claude reads: Would a sentence still stand if a rival had written it? Fail any "best", "leading" or "revolutionary" that carries no proof. |
| Claims are true and shown | Claude reads: Pick the three strongest claims. Does each carry a source, a number or an example, and did you check it? |
| Limits are stated | Claude reads: Does it say who this is not for, or when it does not work? |
| Something only we could write | Claude reads: Point at one thing here that came from our own work, data or method. If nothing did, record a gap. |
| Results and original data | Claude reads: Is there a customer result, a case study or a number of our own, with how it was measured? If there is none yet, record a gap. |
| How we know | Claude reads: Where the page reports a finding, does it say how it was found, when and from how many cases? |
| Why trust the writer | Claude reads: Does the page say what this person has done that makes them worth reading on this subject, with a profile to check? |
| Numbers and examples are current | Claude reads: Are the statistics, prices, product names and examples still right today? |
| Pages support each other | Claude reads: Does it link to the main page on its subject, and does that page link back? |
| New and refreshed pages on a schedule | You: A-L15 |
| First-hand notes and quotes to write from | You: A-M04 |
| One useful asset a quarter: data, a tool or a guide | You: A-C07 |

## Machine access

| What | What checks it |
|---|---|
| No words locked in pictures | Claude reads: Look at the page. Is any fact shown only inside a picture? |
| Nothing covers the page | Claude reads: Open it at phone width. Does anything cover the text before the visitor asked for it? |
| The words are in the HTML, without JavaScript, and no animation hides them | Test: `check-invariants.mjs`, `check-motion.mjs` |
| Little code to download | Test: `check-invariants.mjs` |
| A short brief for AI assistants | Test: `smoke-live.mjs`, `check-invariants.mjs` |

## Brand

| What | What checks it |
|---|---|
| Products are named one way | Claude reads: Is each product or plan called the same thing here as on the home page? |
| No word runs into the link beside it | Test: `site-rules.mjs` |
| The brand name is spelled one way | Test: `site-rules.mjs` |
| One tagline everywhere | Test: `brand.json` |
| Company facts approved by the owner | You: A-L13, A-Q03 |
| Listed where buyers look | You: A-W04 |
| Each new page is posted where buyers talk | You: A-D03 |
| New links and mentions, read monthly | You: A-C04 |
| One real pitch a quarter: press, a guest piece, a talk, a partner | You: A-C06 |

## Local

| What | What checks it |
|---|---|
| Google Business Profile claimed and complete | You: A-C02 |
| Reviews answered, a photo and a post every month | You: A-C03 |
| Address, hours and map link on the contact page, with their data | Test: `contact.astro` |
| Same name, address and phone everywhere | You: A-C05 |

## Watching results

| What | What checks it |
|---|---|
| The buyers' questions put to the AI assistants, every month | You: A-M01 |
| Rivals named, watched and re-read | You: A-M03, A-Q03 |
| Search traffic, positions and questions read weekly | You: A-K01, A-W05 |
| Google's AI answers, exported weekly | You: A-W01 |
| Old and excluded pages found and fixed | You: A-W06, A-Q01 |

## Left out

- 410 for a removed page. Google drops a 404 the same way; a page with a successor redirects.
- PDFs. The template publishes pages, not PDFs. A site that adds one gives it a page with the same facts.
- WordPress plugins and attachment pages. There is no WordPress.
- Paging links in the page head. Google stopped using them, and the lists here fit on one page.
- HowTo data. Google no longer shows it. Steps are numbered on the page instead.
- Event data. Added by a site that runs events.
- Questions on a Google Business Profile. Google closed the feature in November 2025.
- Chat on a Google Business Profile. Google closed it in 2024. WhatsApp or phone does the job.
- Yelp, Yellow Pages and the BBB. They serve the United States. A-C05 lists the directories your own market uses.
