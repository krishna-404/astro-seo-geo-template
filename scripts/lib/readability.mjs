/**
 * Flesch reading ease of English text: 60 and up reads as plain English.
 * Syllables are counted by rule (vowel groups, a silent final e), so a score
 * is good to a few points and is a guide for a rewrite, never a hard gate.
 */
export function syllables(word) {
  const w = word.toLowerCase().replace(/[^a-z]/g, '');
  if (w.length <= 3) return w ? 1 : 0;
  const groups = w.replace(/(?:[^laeiouy]es|[^td]ed|[^laeiouy]e)$/, (m) => m[0]).match(/[aeiouy]+/g);
  return Math.max(1, groups?.length ?? 1);
}

export function fleschEase(text) {
  const words = String(text).match(/[A-Za-z][A-Za-z’']*/g) ?? [];
  const sentences = String(text).split(/[.!?]+(?:\s|$)/).filter((s) => /[A-Za-z]/.test(s));
  if (!words.length || !sentences.length) return 0;
  const beats = words.reduce((n, w) => n + syllables(w), 0);
  return 206.835 - 1.015 * (words.length / sentences.length) - 84.6 * (beats / words.length);
}
