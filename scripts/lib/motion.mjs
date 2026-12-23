/**
 * motion.mjs: the rules about scrolling and animation that text alone can show.
 * check-motion.mjs runs them over src/ (fast, pre-commit) and over dist/.
 *
 * Shared file: change it in the template, not in a site.
 */

/** Blank out comments, keeping every line where it was. */
const uncomment = (text) =>
  text
    .replace(/\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->/g, (c) => c.replace(/[^\n]/g, ' '))
    .replace(/(^|[^:'"`\w])\/\/[^\n]*/g, '$1');

const lineOf = (text, index) => text.slice(0, index).split('\n').length;

/**
 * Everything a page can use to move the visitor. The page is theirs to scroll:
 * a script that scrolls it, a wheel or touch listener that answers for it, and
 * snapping that decides where they stop all take that away.
 */
const TAKEOVER = [
  [/\.(scrollTo|scrollBy|scrollIntoView)\s*\(/g, (m) => `calls ${m[1]}()`],
  [/\b(?:scrollTop|scrollLeft)\s*[-+*]?=(?!=)/g, () => 'sets the scroll position'],
  [/addEventListener\(\s*['"`](wheel|mousewheel|touchmove)['"`]/g, (m) => `listens for ${m[1]}`],
  [/\bon(wheel|touchmove)\s*=/g, (m) => `listens for ${m[1]}`],
  [/scroll-snap-type\s*:\s*(?:y|block|both)\b/g, () => 'snaps the page as it scrolls'],
];

/** A site that has decided otherwise says so, and why, in the file itself. */
const EXCEPTION = /motion-exception:[ \t]*\S.{9,}/;

/** @returns {{line: number, message: string}[]} what is wrong in one source file. */
export function sourceProblems(raw) {
  const text = uncomment(raw);
  const out = [];
  if (!EXCEPTION.test(raw)) {
    for (const [re, say] of TAKEOVER) {
      for (const m of text.matchAll(re)) {
        out.push({ line: lineOf(text, m.index), message: `${say(m)}: the visitor moves the page, nothing else does` });
      }
    }
  }
  // The innermost { … } around each timeline: a shorthand in the same rule is
  // the pair the minifier folds into something no browser accepts.
  for (const m of text.matchAll(/\{([^{}]*)\}/g)) {
    if (!/(?:^|[\s;])animation-timeline\s*:/.test(m[1])) continue;
    const short = /(?:^|[\s;])animation\s*:/.exec(m[1]);
    if (short) {
      out.push({
        line: lineOf(text, m.index + 1 + short.index),
        message: 'has `animation:` next to `animation-timeline:`. The build breaks that pair; write animation-name, -timing-function and -fill-mode',
      });
    }
  }
  return out;
}

/**
 * `animation:` shorthands in built CSS that carry a scroll timeline. Browsers
 * drop the whole declaration, so the animation never runs.
 * @returns {string[]} the declarations
 */
export function foldedTimelines(css) {
  return [...css.matchAll(/(?:^|[{;\s])(animation:[^;{}]+)/g)]
    .map((m) => m[1])
    .filter((d) => /\b(?:view|scroll)\(/.test(d) || /(?:^|[\s,:])--[\w-]/.test(d.replace(/var\((?:[^()]|\([^()]*\))*\)/g, '')));
}
