import { readFileSync } from "node:fs";
import nspell from "nspell";
import { OPAQUE, pageSegments, phraseKey, phraseSetPattern, type Segment } from "../prose.js";
import type { PageRule, Profile, RuleContext } from "../types.js";

const both: Profile[] = ["G", "M"];

function language(ctx: RuleContext): { spelling: "en-US" | "en-GB"; contractions: boolean } {
  const raw = (ctx.config.raw.language ?? {}) as { spelling?: string; contractions?: unknown };
  return {
    spelling: raw.spelling === "en-GB" ? "en-GB" : "en-US",
    contractions: !(raw.contractions === false || raw.contractions === "off"),
  };
}

function contractionPairs(ctx: RuleContext): [string, string][] {
  const [, ...rows] = ctx.config.lists.words("lists/contractions.tsv").map((r) => r.split("\t"));
  return rows.filter((r) => r.length === 2) as [string, string][];
}

export const noContractions: PageRule = {
  scope: "page",
  id: "NL-S001-5",
  check: "S1",
  area: "prose",
  severity: "warning",
  profiles: both,
  section: "B",
  title: "No contractions in docs for translation",
  detects: "A contraction from lists/contractions.tsv, when norma.yaml sets language.contractions: off (for docs that are translated).",
  notFlagged: "Anything, when contractions are on (the default). Code, bold and quoted text.",
  bad: "Don't share your key.   (contractions: off)",
  good: "Do not share your key.",
  run(page, ctx, report) {
    if (language(ctx).contractions) return;
    const pairs = contractionPairs(ctx);
    const longOf = new Map(pairs.map(([short, long]) => [phraseKey(short), long]));
    const re = phraseSetPattern(pairs.map(([short]) => short));
    if (!re) return;
    for (const s of pageSegments(page)) {
      for (const m of s.text.matchAll(re)) {
        if (s.isProtected(m.index!, m.index! + m[0].length)) continue;
        report(s.pos(m.index!), `Write "${longOf.get(phraseKey(m[0]))}", not "${m[0]}". Contractions are off for this site.`);
      }
    }
  },
};

export const contractionStyle: PageRule = {
  scope: "page",
  id: "NL-S001-6",
  check: "S1",
  area: "prose",
  severity: "suggestion",
  profiles: both,
  section: "B",
  title: "Contractions used consistently",
  detects:
    'Profile M: a spelled-out form that has a common contraction ("do not" for "don\'t"). Profile G: a spelled-out form on a page that also uses its contraction.',
  notFlagged: "Anything, when contractions are off. Reference pages, where a plain register is preferred. Code, bold and quoted text.",
  bad: "Don't share it. You do not need to rotate it.",
  good: "Don't share it. You don't need to rotate it.",
  run(page, ctx, report) {
    if (!language(ctx).contractions || page.type === "reference") return;
    const segs = pageSegments(page);
    const pairs = contractionPairs(ctx);
    const shortOf = new Map(pairs.map(([short, long]) => [phraseKey(long), short]));
    const shorts = phraseSetPattern(pairs.map(([short]) => short));
    const longs = phraseSetPattern(pairs.map(([, long]) => long));
    if (!shorts || !longs) return;
    // Profile G only asks for consistency: a spelled-out form counts when the page also uses its contraction.
    const used = new Set<string>();
    if (ctx.config.profile === "G") {
      for (const s of segs) for (const m of s.text.matchAll(shorts)) used.add(phraseKey(m[0]));
      if (used.size === 0) return;
    }
    const why = ctx.config.profile === "M" ? "Profile M uses contractions" : "This page also uses it";
    for (const s of segs) {
      for (const m of s.text.matchAll(longs)) {
        const short = shortOf.get(phraseKey(m[0]))!;
        if (ctx.config.profile === "G" && !used.has(phraseKey(short))) continue;
        if (s.isProtected(m.index!, m.index! + m[0].length)) continue;
        report(s.pos(m.index!), `Consider "${short}" for "${m[0]}". ${why}.`);
      }
    }
  },
};

const DICTIONARIES: Record<string, string> = { "en-US": "dictionary-en", "en-GB": "dictionary-en-gb" };
const spellers = new Map<string, ReturnType<typeof nspell>>();

function speller(locale: string, ctx: RuleContext): ReturnType<typeof nspell> {
  const key = `${locale}|${ctx.config.normaDir ?? ""}`;
  let s = spellers.get(key);
  if (s) return s;
  const base = new URL(import.meta.resolve(DICTIONARIES[locale]));
  s = nspell({ aff: readFileSync(new URL("index.aff", base)), dic: readFileSync(new URL("index.dic", base)) });
  for (const word of ctx.config.lists.words("lists/tech-acronyms.txt")) s.add(word);
  spellers.set(key, s);
  return s;
}

/**
 * Hunspell suggestions slow down sharply on long or foreign words. They are a hint,
 * not the finding, so they stop once a run has spent its budget.
 */
const SUGGEST_BUDGET_MS = 400;
let suggestSpent = 0;

function suggestWith(check: ReturnType<typeof nspell>, word: string): string[] {
  if (word.length > 12 || suggestSpent > SUGGEST_BUDGET_MS) return [];
  const began = performance.now();
  const ideas = check.suggest(word).slice(0, 2);
  suggestSpent += performance.now() - began;
  return ideas;
}

/** A word gets one verdict per run, however many pages it is on. */
const verdictCache = new WeakMap<object, Map<string, string | null>>();
function verdictsFor(check: object): Map<string, string | null> {
  let map = verdictCache.get(check);
  if (!map) {
    map = new Map();
    verdictCache.set(check, map);
  }
  return map;
}

const WORD = /\p{L}[\p{L}'’]*/gu;
/** Characters next to a word that mark a file name, path, domain, handle or identifier. */
const CODEY_BEFORE = /[./_@:\\#$<{[\d-]$/;
const CODEY_AFTER = /^(:\/\/|[/_@\\\d({]|\.\p{L}|-\p{L}*\d|-[\p{L}\d-]*\.\p{L})/u;

export const spelling: PageRule = {
  scope: "page",
  id: "NL-S001-7",
  check: "S1",
  area: "prose",
  severity: "warning",
  profiles: both,
  section: "B.1",
  title: "Spelling",
  detects:
    'A lowercase word that is not in the English dictionary for language.spelling (en-US or en-GB), lists/tech-words.txt or vocab/accept.txt. A word written in the wrong case for an acronym ("api" for "API").',
  notFlagged:
    "Capitalized words and acronyms, which are usually names. Words with capitals inside (GitHub, OAuth). File names, paths, domains and identifiers. Code, bold and quoted text. Words in the other spelling locale, which NL-S001-3 reports.",
  bad: "You recieve an event.\nCall the api.",
  good: "You receive an event.\nCall the API.",
  run(page, ctx, report) {
    const { spelling: locale } = language(ctx);
    const check = speller(locale, ctx);
    const known = new Set(ctx.config.lists.words("lists/tech-words.txt").map((w) => w.toLowerCase()));
    for (const entry of ctx.config.lists.words("vocab/accept.txt")) {
      if (/^[\p{L}'\s-]+$/u.test(entry)) for (const w of entry.split(/[\s-]+/)) known.add(w.toLowerCase());
    }
    const [, ...pairs] = ctx.config.lists.words("lists/spelling-pairs.tsv").map((r) => r.split("\t"));
    for (const pair of pairs) for (const w of pair) known.add(w.toLowerCase());
    const verdicts = verdictsFor(check);
    const suggest = (word: string) => suggestWith(check, word);

    const verdict = (word: string): string | null => {
      if (verdicts.has(word)) return verdicts.get(word)!;
      let result: string | null = null;
      const singular = word.endsWith("s") && word.length > 4 ? word.slice(0, -1) : null;
      if (!check.correct(word) && !(singular && (check.correct(singular) || known.has(singular)))) {
        const upper = word.toUpperCase();
        const plural = word.endsWith("s") ? word.slice(0, -1).toUpperCase() + "s" : null;
        if (check.correct(upper) && upper !== word) result = `Write "${upper}", not "${word}".`;
        else if (plural && check.correct(plural)) result = `Write "${plural}", not "${word}".`;
        else {
          const ideas = suggest(word);
          const hint = ideas.length ? ` Did you mean ${ideas.map((i) => `"${i}"`).join(" or ")}?` : "";
          result = `"${word}" is not in the dictionary.${hint} If it is correct, add it to vocab/accept.txt.`;
        }
      }
      verdicts.set(word, result);
      return result;
    };

    const found: { at: ReturnType<Segment["pos"]>; message: string }[] = [];
    let checked = 0;
    for (const s of pageSegments(page)) checkSegment(s);
    if (checked >= 40 && found.length / checked > 0.25) {
      report(
        { line: 1, column: 1 },
        `Spelling not checked: ${Math.round((100 * found.length) / checked)}% of words are unknown, so this page may not be in ${locale} English. Add it to .norma/ignore.txt, or set language.spelling.`,
      );
      return;
    }
    for (const f of found) report(f.at, f.message);

    function checkSegment(s: Segment) {
      for (const m of s.text.matchAll(WORD)) {
        let word = m[0].replace(/['’]s$/, "").replace(/['’]+$/, "");
        const from = m.index!;
        const to = from + m[0].length;
        if (word.length < 3 || !/^\p{Ll}+(['’]\p{Ll}+)?$/u.test(word)) continue;
        if (CODEY_BEFORE.test(s.text.slice(Math.max(0, from - 1), from)) || CODEY_AFTER.test(s.text.slice(to, to + 40))) continue;
        if (s.text.slice(from - 1, from) === OPAQUE || s.isProtected(from, to)) continue;
        word = word.replace(/’/g, "'");
        checked++;
        if (known.has(word) || known.has(word.replace(/s$/, ""))) continue;
        const message = verdict(word);
        if (message) found.push({ at: s.pos(from), message });
      }
    }
  },
};

export const spellingRules: PageRule[] = [noContractions, contractionStyle, spelling];
