/**
 * site-rules.mjs — the checks every site built from this template has to pass
 * on its built pages, whatever it sells.
 *
 * WHY A MODULE. check-invariants.mjs is edited per site (its CTA rules, its
 * routes), so it cannot be a file every site keeps identical. These rules can:
 * they read only `dist/` and compare a page with the rest of the site. The
 * file is on the shared list (scripts/template-shared.json), so a rule added
 * here reaches every site at its next `npm run template:pull`.
 *
 * A site a rule does not fit says so, with the reason, in
 * marketing/site-check.json → `na`: `{ "<rule id>": "why" }`. A rule that fits
 * all but a few pages keeps running, with those pages under `except`:
 * `{ "<rule id>": { "<how the message starts>": "why" } }`.
 *
 * `run(site, bad)` calls `bad(message)` once per failure. `site` is what
 * `readSite()` returns.
 */
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { readPages, decode, strip, ldNodes } from './html.mjs';

/** The pages a visitor, a payment provider and a search engine all look for. */
const TRUST = [
  ['about', ['/about', '/about-us']],
  ['contact', ['/contact', '/contact-us']],
  ['privacy', ['/privacy-policy', '/privacy']],
  ['terms', ['/terms', '/terms-of-service', '/terms-and-conditions', '/terms-of-use']],
];
/** The last part of a legal page's address, whatever folder it sits in. */
const LEGAL = /\/(privacy|terms|cookies?|refunds?|returns?|cancellations?|shipping|disclaimer|legal|imprint|dpa|eula)(-(policy|notice|statement|terms|of-(use|service|sale)|(and-)?conditions))?$/;
const SITEMAP_PAGES = ['/sitemap', '/site-map'];
/** A page about the visitor's own session has nothing to rank for. */
const PRIVATE = /\/(thanks|thank-you|search|cart|checkout|account|login|signin|sign-in|signup|sign-up|dashboard|admin)(\/|$)/;
const ARCHIVE = /\/(tag|tags|category|categories|page)\/|\/(19|20)\d\d(\/\d\d?)?$/;
const OFFER_TYPES = ['Service', 'Product', 'SoftwareApplication', 'WebApplication', 'MobileApplication'];
const MAX_IMAGE_KB = 300;
/** Shared five-word runs, as a share of the two pages' runs together. */
const DUPLICATE_AT = 0.6;

const attr = (tag, name) => {
  const m = tag.match(new RegExp(`\\s${name}=(?:"([^"]*)"|'([^']*)')`, 'i'));
  return m ? decode(m[1] ?? m[2]) : null;
};
const meta = (html, name) => {
  for (const [tag] of html.matchAll(/<meta\s[^>]*>/g)) {
    if (attr(tag, 'property') === name || attr(tag, 'name') === name) return attr(tag, 'content');
  }
  return null;
};
const typesOf = (node) => [node?.['@type'] ?? []].flat();

/** Every typed node on a page, nested ones included. */
function allNodes(html) {
  const out = [];
  const walk = (v) => {
    if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === 'object') {
      if (v['@type']) out.push(v);
      Object.values(v).forEach(walk);
    }
  };
  walk(ldNodes(html));
  return out;
}

const mainOf = (html) => html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1] ?? html;

/**
 * Runs every rule through the site's own `check(title, fn)`, leaving out what
 * site-check.json excuses. An exception that excuses nothing fails, so the
 * list cannot outlive the reason for it.
 */
export function runRules(site, check, { na = {}, except = {} } = {}) {
  for (const rule of RULES) {
    if (na[rule.id]) {
      console.log(`→ ${rule.title}\n   n/a: ${na[rule.id]}`);
      continue;
    }
    check(rule.title, (bad) => {
      const starts = Object.keys(except[rule.id] ?? {});
      const used = new Set();
      rule.run(site, (message) => {
        const hit = starts.find((s) => message.startsWith(s));
        if (hit) used.add(hit);
        else bad(message);
      });
      for (const s of starts) if (!used.has(s)) bad(`site-check.json excuses "${s}" from ${rule.id}, and nothing needs it`);
    });
  }
}

/** The site paths a piece of HTML links to, without query, hash or trailing slash. */
export function linkedRoutes(html, origin) {
  const out = new Set();
  for (const [tag] of html.matchAll(/<a\s[^>]*>/g)) {
    let href = attr(tag, 'href') ?? '';
    if (origin && href.startsWith(origin)) href = href.slice(origin.length) || '/';
    if (!/^\/(?!\/)/.test(href)) continue;
    out.add(href.replace(/[?#].*$/, '').replace(/(.)\/$/, '$1') || '/');
  }
  return out;
}

/** Width and height of a PNG, JPEG or WebP, or null for anything else. */
export function imageSize(buf) {
  if (buf.length > 24 && buf.toString('latin1', 1, 4) === 'PNG') {
    return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  }
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    let i = 2;
    while (i + 9 < buf.length && buf[i] === 0xff) {
      const marker = buf[i + 1];
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
        return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
      }
      i += 2 + buf.readUInt16BE(i + 2);
    }
    return null;
  }
  if (buf.length > 30 && buf.toString('latin1', 8, 12) === 'WEBP') {
    const kind = buf.toString('latin1', 12, 16);
    if (kind === 'VP8X') return { width: 1 + buf.readUIntLE(24, 3), height: 1 + buf.readUIntLE(27, 3) };
    if (kind === 'VP8 ') return { width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff };
    if (kind === 'VP8L') {
      const b = buf.readUInt32LE(21);
      return { width: (b & 0x3fff) + 1, height: ((b >> 14) & 0x3fff) + 1 };
    }
  }
  return null;
}

function shingles(text) {
  const words = text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
  const out = new Set();
  for (let i = 0; i + 5 <= words.length; i += 1) out.add(words.slice(i, i + 5).join(' '));
  return out;
}

/**
 * The built site as the rules read it.
 *
 * @param {{ dist?: string, brand: string, contentDirs?: string[] }} opts
 *   contentDirs: collection route directories, e.g. ['blog', 'glossary']
 */
export function readSite({ dist = 'dist', brand, contentDirs = [] }) {
  const pages = readPages(dist).map((p) => ({
    ...p,
    noindex: /<meta name="robots" content="[^"]*noindex/.test(p.html),
  }));
  const home = pages.find((p) => p.route === '/');
  const canonical = home?.html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
  return {
    dist,
    brand,
    contentDirs,
    pages,
    home,
    origin: canonical ? new URL(canonical).origin : null,
    indexable: pages.filter((p) => !p.noindex && p.route !== '/404'),
    byRoute: new Map(pages.map((p) => [p.route, p])),
  };
}

export const RULES = [
  {
    id: 'trust-pages',
    // A buyer, a payment provider and a quality rater all look for these four.
    title: 'about, contact, privacy and terms pages exist and the footer links to each',
    run({ byRoute, home, origin }, bad) {
      const footer = [...(home?.html ?? '').matchAll(/<footer\b[\s\S]*?<\/footer>/g)].map((m) => m[0]).join('');
      const links = linkedRoutes(footer, origin);
      for (const [name, routes] of TRUST) {
        const route = routes.find((r) => byRoute.has(r));
        if (!route) bad(`no ${name} page (looked for ${routes.join(', ')})`);
        else if (!links.has(route)) bad(`the homepage footer does not link to ${route}`);
      }
    },
  },
  {
    id: 'legal-english',
    // Two texts of one contract can disagree, and only one of them was approved.
    title: 'legal pages are in English only',
    run({ pages }, bad) {
      for (const p of pages) {
        const lang = p.html.match(/<html\b[^>]*\slang="([^"]+)"/)?.[1];
        if (LEGAL.test(p.route) && lang && !/^en\b/i.test(lang)) bad(`${p.route} is in "${lang}"; link to the English page and redirect this address to it`);
      }
    },
  },
  {
    id: 'contact-ways',
    // A form alone loses the visitor who will not type into one.
    title: 'the contact page gives at least two ways to reach the company',
    run({ byRoute }, bad) {
      const page = TRUST[1][1].map((r) => byRoute.get(r)).find(Boolean);
      if (!page) return;
      const main = mainOf(page.html);
      const ways = [
        /<form\b/.test(main) && 'form',
        /href="mailto:/.test(main) && 'email',
        /href="tel:/.test(main) && 'phone',
        /href="https:\/\/(wa\.me|api\.whatsapp\.com)/.test(main) && 'WhatsApp',
      ].filter(Boolean);
      if (ways.length < 2) bad(`${page.route} offers ${ways.join(', ') || 'nothing'}; add a second way`);
    },
  },
  {
    id: 'private-noindex',
    title: 'thank-you, search, cart, checkout and account pages are noindex',
    run({ indexable }, bad) {
      for (const p of indexable) if (PRIVATE.test(p.route)) bad(`${p.route} can be indexed`);
    },
  },
  {
    id: 'no-archives',
    // A tag or date archive repeats other pages' text and answers no search.
    title: 'no indexable tag, category, date or page-N archive',
    run({ indexable }, bad) {
      for (const p of indexable) if (ARCHIVE.test(p.route)) bad(`${p.route} is an archive page; noindex it or drop it`);
    },
  },
  {
    id: 'no-placeholders',
    // "Founder name" and "Office address goes here" reached a live site: the
    // source grep looks for TODO, and these are ordinary words.
    title: 'no page to be indexed still carries a placeholder',
    run({ indexable, origin }, bad) {
      // The template itself is made of them.
      if (/\bexample\.com$/.test(origin ?? '')) return;
      const re = /lorem ipsum|\bTODO\b|\bTBD\b|\[TO CONFIRM|\b(Founder|Expert|Author) name\b|\bgo(?:es)? here(?: once|\.|$)/;
      for (const p of indexable) {
        const text = strip(p.html.replace(/<(code|pre)\b[\s\S]*?<\/\1>/g, ' '));
        const m = text.match(re);
        if (m) bad(`${p.route} says "${text.slice(Math.max(0, m.index - 40), m.index + 40).trim()}"`);
      }
    },
  },
  {
    id: 'every-page-linked',
    // The link graph covers content entries; a hand-made page could still ship
    // with nothing pointing at it.
    title: 'another page links to every indexable page',
    run({ pages, indexable, origin }, bad) {
      const linked = new Set();
      for (const p of pages) {
        if (SITEMAP_PAGES.includes(p.route)) continue;
        for (const r of linkedRoutes(p.html, origin)) if (r !== p.route) linked.add(r);
      }
      for (const p of indexable) if (p.route !== '/' && !linked.has(p.route)) bad(`nothing links to ${p.route}`);
    },
  },
  {
    id: 'near-duplicates',
    // Unique titles do not stop two pages carrying the same body.
    title: 'no two indexable pages say nearly the same thing',
    run({ indexable }, bad) {
      const sets = indexable
        .map((p) => ({ route: p.route, set: shingles(strip(mainOf(p.html))) }))
        .filter((p) => p.set.size >= 100);
      // One line per page, naming its closest copy: a directory of look-alikes
      // would otherwise print every pair.
      const close = new Map();
      const note = (route, other, share) => {
        const was = close.get(route) ?? { n: 0, share: 0 };
        close.set(route, { n: was.n + 1, ...(share > was.share ? { other, share } : { other: was.other, share: was.share }) });
      };
      for (let i = 0; i < sets.length; i += 1) {
        for (let j = i + 1; j < sets.length; j += 1) {
          const [a, b] = [sets[i], sets[j]];
          let same = 0;
          for (const s of a.set) if (b.set.has(s)) same += 1;
          const share = same / (a.set.size + b.set.size - same);
          if (share < DUPLICATE_AT) continue;
          note(a.route, b.route, share);
          note(b.route, a.route, share);
        }
      }
      for (const [route, c] of close) {
        bad(`${route} shares ${Math.round(c.share * 100)}% of its text with ${c.other}${c.n > 1 ? `, and is close to ${c.n - 1} more` : ''}`);
      }
    },
  },
  {
    id: 'breadcrumbs',
    title: 'every indexable page below the top level carries a BreadcrumbList',
    run({ indexable, byRoute }, bad) {
      const langAt = (route) => byRoute.get(route)?.html.match(/<html\b[^>]*\slang="([^"]+)"/)?.[1];
      for (const p of indexable) {
        const parts = p.route.split('/').slice(1);
        // /hi/about is top level when /hi is the home page in another language.
        const inLang = langAt(`/${parts[0]}`) && langAt(`/${parts[0]}`) !== langAt('/');
        if (parts.length - (inLang ? 1 : 0) < 2) continue;
        if (!allNodes(p.html).some((n) => typesOf(n).includes('BreadcrumbList'))) bad(`${p.route} has no BreadcrumbList`);
      }
    },
  },
  {
    id: 'offer-schema',
    // An engine asked "what does it cost" reads the typed offer first.
    title: 'pricing and solution pages carry Service, Product or SoftwareApplication data',
    run({ indexable }, bad) {
      for (const p of indexable) {
        if (p.route !== '/pricing' && !/^\/(solutions|services|products)\/[^/]+$/.test(p.route)) continue;
        const types = allNodes(p.html).flatMap(typesOf);
        if (!types.some((t) => OFFER_TYPES.includes(t))) bad(`${p.route} carries none of ${OFFER_TYPES.slice(0, 3).join(', ')}`);
      }
    },
  },
  {
    id: 'video-schema',
    // A silent loop used as a picture is not a video to index.
    title: 'every page with a playable video carries VideoObject data',
    run({ indexable }, bad) {
      for (const p of indexable) {
        const plays =
          /<video\b[^>]*\scontrols/.test(p.html) ||
          /<iframe\b[^>]*(youtube(-nocookie)?\.com|player\.vimeo\.com)/.test(p.html);
        if (plays && !allNodes(p.html).some((n) => typesOf(n).includes('VideoObject'))) bad(`${p.route} plays a video without VideoObject`);
      }
    },
  },
  {
    id: 'no-self-rating',
    // Google does not allow a company to mark up reviews of itself on its own site.
    title: 'no review or rating markup on the company itself',
    run({ pages }, bad) {
      for (const p of pages) {
        for (const n of allNodes(p.html)) {
          const own = typesOf(n).some((t) => t === 'Organization' || t.endsWith('Business'));
          if (own && (n.aggregateRating || n.review)) bad(`${p.route} puts ${n.aggregateRating ? 'aggregateRating' : 'review'} on its own ${typesOf(n).join('/')}`);
        }
      }
    },
  },
  {
    id: 'visible-date',
    // A date only in the markup is a claim the reader cannot see.
    title: 'every content page shows its date',
    run({ indexable, contentDirs }, bad) {
      for (const p of indexable) {
        const dir = contentDirs.find((d) => p.route.startsWith(`/${d}/`));
        if (dir && !/<time\b/.test(mainOf(p.html))) bad(`${p.route} shows no <time>`);
      }
    },
  },
  {
    id: 'sitemap-page',
    title: 'a sitemap page lists every indexable page',
    run({ byRoute, indexable, origin }, bad) {
      const page = SITEMAP_PAGES.map((r) => byRoute.get(r)).find(Boolean);
      if (!page) return bad(`no sitemap page (looked for ${SITEMAP_PAGES.join(', ')})`);
      // A site in several languages has one in each: /hi/sitemap.
      const own = [...byRoute.values()].filter((p) => SITEMAP_PAGES.some((r) => p.route.endsWith(r)));
      const links = new Set(own.flatMap((p) => [...linkedRoutes(mainOf(p.html), origin)]));
      for (const p of indexable) if (!own.includes(p) && !links.has(p.route)) bad(`${page.route} does not list ${p.route}`);
    },
  },
  {
    id: 'social-card',
    // BaseLayout declares 1200x630 for whatever file it is handed.
    title: 'social tags are complete and the card is a real 1200×630 image',
    run({ indexable, origin, dist }, bad) {
      const need = ['og:title', 'og:description', 'og:type', 'og:url', 'og:image', 'og:site_name', 'twitter:card', 'twitter:title', 'twitter:description', 'twitter:image'];
      const seen = new Set();
      for (const p of indexable) {
        const missing = need.filter((n) => !meta(p.html, n));
        if (missing.length) bad(`${p.route} is missing ${missing.join(', ')}`);
        const image = meta(p.html, 'og:image');
        if (!image || seen.has(image)) continue;
        seen.add(image);
        if (!origin || !image.startsWith(origin)) continue;
        const file = join(dist, decodeURIComponent(new URL(image).pathname));
        if (!existsSync(file)) { bad(`${p.route} card ${image} is not in the build`); continue; }
        const size = imageSize(readFileSync(file));
        if (!size) bad(`${p.route} card ${image} is not a PNG, JPEG or WebP`);
        else if (size.width !== 1200 || size.height !== 630) bad(`${p.route} card is ${size.width}×${size.height}, not 1200×630`);
      }
    },
  },
  {
    id: 'clean-urls',
    title: 'URLs are lowercase words joined by hyphens',
    run({ indexable }, bad) {
      for (const p of indexable) if (!/^\/([a-z0-9]+(-[a-z0-9]+)*(\/|$))*$/.test(p.route)) bad(`${p.route}`);
    },
  },
  {
    id: 'https-only',
    // One http:// asset makes the browser mark the whole page as not secure.
    title: 'nothing loads over http://, and no link to this site uses it',
    run({ pages, origin }, bad) {
      const host = origin ? new URL(origin).host : null;
      for (const p of pages) {
        for (const [tag, name] of p.html.matchAll(/<(img|script|iframe|video|audio|source|link|a|form)\s[^>]*>/g)) {
          for (const a of ['src', 'href', 'action', 'poster']) {
            const url = attr(tag, a) ?? '';
            if (!url.startsWith('http://')) continue;
            if (name === 'a' && new URL(url).host !== host) continue;
            bad(`${p.route} <${name}> uses ${url}`);
          }
        }
      }
    },
  },
  {
    id: 'image-weight',
    // Width and height reserve the space, so the text does not jump.
    title: `images are under ${MAX_IMAGE_KB} KB and declare width and height`,
    run({ pages, dist }, bad) {
      const heavy = new Set();
      for (const p of pages) {
        for (const [tag] of p.html.matchAll(/<img\s[^>]*>/g)) {
          const src = attr(tag, 'src') ?? '';
          // An empty picture a script fills in later has no size to declare.
          if (src.startsWith('data:')) continue;
          if (!attr(tag, 'width') || !attr(tag, 'height')) bad(`${p.route} ${src.slice(0, 80)} has no width and height`);
          if (!/^\/(?!\/)/.test(src) || heavy.has(src)) continue;
          const file = join(dist, decodeURIComponent(src.replace(/[?#].*$/, '')));
          const kb = existsSync(file) ? Math.round(statSync(file).size / 1024) : 0;
          if (kb > MAX_IMAGE_KB) { heavy.add(src); bad(`${src} is ${kb} KB`); }
        }
      }
    },
  },
  {
    id: 'joined-words',
    // Astro 7's default compression drops the line break before a link.
    title: 'no word runs into the link beside it',
    run({ pages }, bad) {
      for (const p of pages) {
        for (const [hit] of mainOf(p.html).matchAll(/[a-z,;:]{2}<a\s[^>]*>[A-Za-z][^<]*|[^<>]+<\/a>[a-z]{3,}/g)) {
          bad(`${p.route} runs "${strip(hit.replace(/<a\s[^>]*>|<\/a>/, '|'))}" together (compressHTML: true in astro.config.mjs keeps the space)`);
        }
      }
    },
  },
  {
    id: 'brand-name',
    // Two spellings read as two companies to an engine that matches names.
    title: 'the brand name is spelled one way',
    run({ pages, brand }, bad) {
      const squash = (s) => s.toLowerCase().replace(/[\s-]+/g, '');
      const letters = [...squash(brand)].map((c) => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('[\\s-]?');
      // Not inside a domain, an email address, a handle or a longer word.
      const re = new RegExp(`(?<![\\p{L}\\p{N}@./_-])${letters}(?![\\p{L}\\p{N}@/_-]|\\.\\p{L})`, 'giu');
      // A one-word brand can be an ordinary word too: a docket, a voice.
      const word = /^\p{Lu}\p{Ll}+$/u.test(brand) ? brand.toLowerCase() : null;
      const seen = new Set();
      for (const p of pages) {
        // Code keeps its own spelling and a logo is a drawing, so neither counts:
        // the link home, or anything marked data-logo.
        // Inline tags go first: a name set in two colours is still one word.
        const text = strip(
          p.html
            .replace(/<(code|pre)\b[\s\S]*?<\/\1>/g, ' ')
            .replace(/<a\s[^>]*href="\/"[\s\S]*?<\/a>/g, ' ')
            .replace(/<span\s[^>]*data-logo[\s\S]*?<\/span>/g, ' ')
            .replace(/<\/?(span|b|i|em|strong)\b[^>]*>/g, '')
        );
        for (const [found] of text.matchAll(re)) {
          if ([brand, brand.toUpperCase(), word].includes(found) || seen.has(found)) continue;
          seen.add(found);
          bad(`"${found}" on ${p.route}, but the brand is "${brand}"`);
        }
      }
    },
  },
  {
    id: 'entity-visible',
    // Data about the company that no visitor can see is not trusted.
    title: 'the phone, email and profiles in the company data are visible on the site',
    run({ pages, home }, bad) {
      const org = allNodes(home?.html ?? '').find((n) => typesOf(n).includes('Organization') && n.url);
      if (!org) return;
      const hrefs = new Set();
      for (const p of pages) for (const [tag] of p.html.matchAll(/<a\s[^>]*>/g)) hrefs.add((attr(tag, 'href') ?? '').replace(/\/$/, ''));
      const digits = (s) => String(s).replace(/\D/g, '');
      if (org.email && !hrefs.has(`mailto:${org.email}`)) bad(`${org.email} is in the data and on no page`);
      const phone = org.telephone ?? [org.contactPoint ?? []].flat().find((c) => c.telephone)?.telephone;
      if (phone && ![...hrefs].some((h) => h.startsWith('tel:') && digits(h) === digits(phone))) bad(`${phone} is in the data and on no page`);
      for (const url of [org.sameAs ?? []].flat()) if (!hrefs.has(url.replace(/\/$/, ''))) bad(`${url} is in sameAs and no page links to it`);
    },
  },
];
