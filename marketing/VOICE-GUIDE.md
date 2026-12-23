# House voice guide

<!-- TODO: filled by the /onboard-marketing skill, then edited by hand. The
     structure below is the part that transfers between businesses; every
     TODO is the part that cannot. A voice guide with the TODOs still in it
     is a sign the onboarding interview has not happened — run it. -->

The point of this document is not that AI must never touch a draft. The point
is that a piece which reads like nobody in particular wrote it has failed,
whoever typed it. The mechanical half of this standard is enforced by
`npm run check:voice` (rules in `src/data/voice.json`); this file carries the
half only judgement can check.

**The default stance is straightforward messaging.** Plain, objective, concrete
copy that says what you do and proves it — not brochure language, not hype, not
false empathy. The transferable rules for it (read-aloud test, lead with *what*,
"you" outnumbers "we", cut anyone-could-say-it claims, specificity over brevity,
be concrete) live in `marketing/site-blueprint.md § 6` and are folded into the
house rules below. They are the default because plain objective copy measurably
converts better than promotional "marketese" — this is a standard, not a taste.

**Two rules come before all the others.** They are the owner's, and they hold
on every site:

1. **Don't fill with unnecessary words and clarifications.** Say it once. If a
   sentence needs explaining, rewrite the sentence. Cut the warm-up, the
   recap, the caveat nobody asked for and the line that says what the next
   line will say.
2. **Talk like a human to a human.** Write what you would say across a table:
   contractions, short words, "you" and "we", a bit of warmth. If you would
   feel silly saying it out loud, it goes.

| Not this | This |
|---|---|
| We are committed to responding to all enquiries in a timely manner. | We usually reply within one working day. |
| Please note that all fields marked with an asterisk are required. | *(mark the optional ones instead, and say nothing)* |
| Oops! Something went wrong. | That didn't send. Your message is still here, so try again. |
| The page you are looking for could not be found or may have been moved. | We can't find that page. |
| Submit | Send message |

They cover everything a visitor reads: headings, buttons, labels, errors, empty
pages, emails, posts. Short does not mean clipped, and human does not mean
jokey: a fact, a source or a condition that changes the reader's decision stays.

## 1. The reader

<!-- TODO: one specific person, not a persona deck. What do they already
     know? What have they been burned by? What do they type into a search
     box at 11pm? Write to that person in every piece. -->

- Second person, singular. The reader owns the problem; write to them, not
  about "users" or "businesses".

## 2. The stance: what gives us the right to speak

<!-- TODO: the specific experience, data, or position that makes this site
     worth reading. If a sentence could carry any competitor's logo, it is
     not stance, it is filler. -->

## 2b. Tone — where this voice sits, and what it sounds like

<!-- TODO: filled by /onboard-marketing step 8, against fetched examples:
     the category read aloud (marketing/landscape.md § 7), the four
     tone-of-voice dimensions, the published voice guides closest to this
     register. Cite the guide a rule came from; a rule from memory is a
     guess. -->

| Dimension | The category sits | This site sits | Because |
|---|---|---|---|
| Funny — serious | TODO | TODO (start from: serious, with a light touch) | |
| Formal — casual | TODO | TODO (start from: casual, never sloppy) | |
| Respectful — irreverent | TODO | TODO (start from: respectful) | |
| Enthusiastic — matter-of-fact | TODO | TODO (start from: matter-of-fact and warm) | |

The register decision from `marketing/landscape.md` (inside the category's
norms or outside them): TODO.

**This, not that** — five pairs the owner corrected:

| The category writes | This site writes |
|---|---|
| TODO | TODO |

Guides cited: TODO (name, URL, the rule taken).

## 3. House rules

1. Lead with the specific: a person, a number, a named form, a scene. Never
   with the category ("In the world of…").
2. State the fact, then explain it. Definition-sentence openings.
3. Short paragraphs: two to five sentences, one idea each.
4. Say the noun again. No synonym rotation to avoid repetition.
5. Every claim carries its source. The Sources block is part of the product.
6. Rhythm: build the case in two full sentences, land it in four words.
7. Close on the specific thing the piece was about. A closing line that
   would fit any company on earth gets cut.
8. Bold is a scanning aid for the term a reader will search later, never
   emphasis.
9. If the answer is genuinely unclear, say it is unclear and say who
   decides. That is precision, not hedging.
10. Lead with *what*. Open on what you do or what the page answers — never on
    vision, mission or mood.
11. "You/your" outnumbers "I/we/our". Write to the person who owns the
    problem, not about yourself.
12. The read-aloud test: delete any sentence you would not say out loud to the
    reader's face. No false empathy — don't tell them how they feel; let a real
    example carry it.
13. Remove all mannered prose. Mannered prose substitutes metaphor and
    flourish for direct statement ("a dial worth turning" for "a parameter
    worth varying"); it exists to display the writer, and it is imprecise.
    When a literal phrase is available, use it. The line is the last line
    of every prompt that writes for this site (`src/data/voice.json →
    prompt.standing`; `marketing/content-guidelines.md § 0`).
14. <!-- TODO: the rule specific to this business that the others miss. -->

## 4. Words

The banned and watch lists are data, not prose: `src/data/voice.json`. Its
`fillerPhrases` are the mechanical half of the first rule above, and
`check:voice` runs them over page copy as well as content. The
`site` layer there carries this brand's own bans (self-praise words, category
clichés) and its `keepWords` — vocabulary used on purpose that no rewrite may
"fix". <!-- TODO: fill site layer via /onboard-marketing. -->

## 5. Integrity rails (these beat every stylistic rule)

1. No invented facts. Every number, name, date and claim traces to a source
   listed with the piece, or is marked `[VERIFY]` and held.
2. No fabricated statistics, customers, testimonials, ratings or case
   studies. Empty stays empty — omitting is fine, asserting is not.
3. Worked examples are labelled hypothetical and use round numbers.
4. State figures flat and unattributed unless the attribution is real. "We
   measured" claims a measurement; make it only when one happened.
5. <!-- TODO: the domain-specific boundary (regulated advice, geography,
      claims the product cannot yet support). -->

## 6. The ship checklist (judgement half — run after check:voice is green)

- [ ] Cut pass: delete every sentence that repeats, warms up or clarifies.
      Then take one word out of each heading and button if you can.
- [ ] Read the page to an imaginary person across a table. Fix every line you
      would not say to them.
- [ ] Read the close aloud. Would it fit any company on earth?
- [ ] Blank a load-bearing word in any sentence: could a stranger guess it?
      A guessable sentence carries no information.
- [ ] Summarise each paragraph in one line. A paragraph you cannot, goes.
- [ ] Does the piece contain the thing declared in `proprietary` — and could
      an LLM with no access to this business have produced it?
- [ ] Does the title say what the searcher types (check `npm run insights`),
      not what a keyword tool invented?
- [ ] Every number traced; every `[VERIFY]` resolved or the piece held.
- [ ] `npm run audit:pages -- --page <route>` read; every FIX the page can
      honestly satisfy, done (`marketing/page-guidelines.md § 1`).
- [ ] Mannered prose removed: no metaphor standing in for a literal phrase.

## Log

| Date | Change |
|---|---|
| <!-- YYYY-MM-DD --> | Created from the template. Fill with /onboard-marketing; record the examples shown and what the owner chose. |
