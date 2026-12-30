# From a good idea to a finished page

Read this after the brief is written and before the bands are built. The
numbers come from taste-skill 2.6 (github.com/Leonxlnx/taste-skill, MIT), which
measured sixteen pages that hold a visitor and about a hundred award winners.
They are put in our words and cut to what this template can do: words in the
HTML, movement in CSS, nothing pinned but a `Film.astro`. They are starting
points. The brief wins where it says otherwise.

## 1. Give every band one role

Write the role next to each band in the brief. Two neighbours never share one.

| Role | What the visitor sees | On this template |
|---|---|---|
| Picture | A photo, a scene or a product screen carries the band; one short line beside it | the horizon, `<Picture>`, a figure |
| Statement | One sentence, two lines at most, large | `.display` on a plain band |
| Split | The picture on one side, a claim and a line or two on the other | `.hero__grid`, a two-column band |
| Quiet | Under 25 words and one small thing | a plain band with room around it |
| Working | Prices, a form, hours, questions | the pricing table, `ContactForm`, `Faq` |

- One or two quiet bands per page. They are what makes the big one look big.
- The working bands keep the page's type, colour and scale. A white slab with
  a form in it, dropped at the end, is where most good pages fall apart.
- If a page feels thin, give the important thing more room. Do not add bands.
- `npm run design:shoot` prints this as numbers for each page: height, words,
  largest type and share of picture per band, and says what reads as one.

## 2. Finish each picture

**Photograph.** It fills its band or at least 60% of it, and the frame cuts it
on a side or two. Name the subject in three words, then set `object-position`
so the subject sits on a third and is whole. The phone gets its own crop. All
the photos on a page share one light: whites and darkest tones agree. If a
photo could be swapped for another with no change to the words beside it, it
proves nothing. A small picture alone in a large empty band is the most common
fault: enlarge it, put it beside the words, or drop it.

**Product screen.** Show the whole window or cut it with the band's edge, never
a thumbnail. Five to eight rows of the data it really holds. One row selected
and explained, one accent colour for what matters. A screen where every row
looks alike shows no moment. Sample data is labelled as sample.

**Figure or chart.** Name each line at its end, in its own colour, and delete
the legend. The one the sentence is about is thick and in the accent; the rest
are thin and grey. Put the finding above it as the headline.

**Type as the picture.** One step only: the largest type is at least six times
the smallest. Over 80px, line height 0.9 to 0.96 and tighter tracking. Move one
thing (a line stepped in, a figure cut by the edge) and leave the rest alone.

**Plans, quotes, logos.** The recommended plan is larger or darker than the
others, not the same box with a badge. A quote stands beside what it is about,
with the person, the trade, the place and the date. Logos are one ink, one
height, and only real customers.

## 3. Three scroll effects that need no script

Each was run in Chromium on 30 December 2026 at 1440 and 375, with motion on
and reduced. Take one for a page, on the band it explains, beside the moves in
`motion.css`. All words stay in the HTML and are readable before it plays.
Keep the longhands: the minifier breaks `animation:` beside a timeline. No
parent may have `overflow: hidden`; use `clip`.

**A picture that opens to the full width.** For the one photo or screen the page
is about. Nothing below it moves.

```css
@media (prefers-reduced-motion: no-preference) {
  @supports (animation-timeline: view()) {
    .grow {
      animation-name: grow;
      animation-timing-function: linear;
      animation-fill-mode: both;
      animation-timeline: view();
      animation-range: entry 10% cover 50%;
    }
    @keyframes grow {
      from { clip-path: inset(10% 20% round 1.5rem); }
      to { clip-path: inset(0 round 0); }
    }
  }
}
```

**A band that slides over the one before.** The two bands share a parent. The
held band must fit on the screen and hold no links: a covered link can still
take keyboard focus. On a phone they scroll as usual.

```css
@media (min-width: 64rem) and (min-height: 45rem) and (prefers-reduced-motion: no-preference) {
  .hold { position: sticky; top: 0; }
  .over { position: relative; z-index: 1; border-radius: var(--radius-lg) var(--radius-lg) 0 0; }
}
```

**A row of pictures that turn as they pass.** For five or more things of equal
rank: rooms, dishes, finished jobs. It is a list that scrolls sideways, so it
works by touch, wheel and keyboard. Give the list `tabindex="0"`,
`role="group"` and a name.

```css
.reel {
  display: flex;
  gap: 1rem;
  margin: 0;
  padding: 1rem calc(50% - min(38vw, 13rem));
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  list-style: none;
}
.reel > li { flex: 0 0 min(76vw, 26rem); scroll-snap-align: center; }
@media (prefers-reduced-motion: no-preference) {
  @supports (animation-timeline: view()) {
    .reel > li {
      animation-name: reel;
      animation-timing-function: linear;
      animation-fill-mode: both;
      animation-timeline: view(inline);
    }
    @keyframes reel {
      from { transform: perspective(60rem) rotateY(28deg) scale(.86); }
      50% { transform: none; }
      to { transform: perspective(60rem) rotateY(-28deg) scale(.86); }
    }
  }
}
```

## 4. The last look

1. Shrink the desktop shot to a quarter. The groups should still be clear. If
   small text is scattered, bring it together.
2. Read only the headings, in order. They should make sense as a paragraph.
3. Cover the logo. Could a rival use this page unchanged? Then the idea is
   missing, and polish will not add it.
4. Put the weakest band beside the same band on one of the references from the
   brief. Name the difference and fix it. Then look again.
