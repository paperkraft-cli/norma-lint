import { toString } from "mdast-util-to-string";
import type { Link } from "mdast";
import { visit } from "unist-util-visit";
import { OPAQUE, pageSegments, phraseBody, phraseKey, phrasePattern, phraseSetPattern, sentences, startsSentence, type Segment } from "../prose.js";
import type { PageRule, Position, Profile, Report, RuleContext } from "../types.js";
import { start } from "./util.js";

const both: Profile[] = ["G", "M"];

const acceptedCache = new WeakMap<Segment, { start: number; end: number }[]>();

/** Ranges matched by vocab/accept.txt. Entries are case-sensitive regular expressions. */
function acceptedRanges(segment: Segment, ctx: RuleContext): { start: number; end: number }[] {
  const cached = acceptedCache.get(segment);
  if (cached) return cached;
  const out: { start: number; end: number }[] = [];
  acceptedCache.set(segment, out);
  for (const entry of ctx.config.lists.words("vocab/accept.txt")) {
    let re: RegExp;
    try {
      re = new RegExp(`(?<![\\p{L}\\p{N}_])(?:${entry})(?![\\p{L}\\p{N}_])`, "gu");
    } catch {
      continue;
    }
    for (const m of segment.text.matchAll(re)) out.push({ start: m.index!, end: m.index! + m[0].length });
  }
  return out;
}

interface MatchOptions {
  /** Skip matches inside bold text and quotes (UI labels, error messages). Default true. */
  skipLabels?: boolean;
  /** Skip matches that overlap an accept.txt entry. Default true. */
  skipAccepted?: boolean;
  kinds?: Segment["kind"][];
}

/** Calls `found` for every match of `re` in the page's prose, outside code and protected text. */
function eachMatch(
  segments: Segment[],
  ctx: RuleContext,
  re: RegExp,
  found: (m: RegExpMatchArray, segment: Segment) => void,
  opts: MatchOptions = {},
): void {
  for (const segment of segments) {
    if (opts.kinds && !opts.kinds.includes(segment.kind)) continue;
    const accepted = opts.skipAccepted === false ? [] : acceptedRanges(segment, ctx);
    for (const m of segment.text.matchAll(re)) {
      const from = m.index!;
      const to = from + m[0].length;
      if (opts.skipLabels !== false && segment.isProtected(from, to)) continue;
      if (accepted.some((r) => from < r.end && to > r.start)) continue;
      found(m, segment);
    }
  }
}

const setPatterns = new Map<string, RegExp | null>();

/** Like eachMatch, for every phrase of a list in one pass. `found` gets the list entry that matched. */
function eachPhrase(
  segments: Segment[],
  ctx: RuleContext,
  phrases: string[],
  found: (m: RegExpMatchArray, segment: Segment, phrase: string) => void,
  opts: MatchOptions = {},
): void {
  const id = phrases.join("\n");
  if (!setPatterns.has(id)) setPatterns.set(id, phraseSetPattern(phrases));
  const re = setPatterns.get(id);
  if (!re) return;
  const byKey = new Map(phrases.map((p) => [phraseKey(p), p]));
  eachMatch(segments, ctx, re, (m, s) => found(m, s, byKey.get(phraseKey(m[0])) ?? m[0]), opts);
}

function at(segment: Segment, offset: number) {
  return segment.pos(offset);
}

const quote = (s: string) => `"${s.replace(/\s+/g, " ")}"`;

export const voice: PageRule = {
  scope: "page",
  id: "NL-W001",
  check: "W1",
  area: "prose",
  severity: "suggestion",
  profiles: both,
  section: "4.1",
  title: "Second person and present tense",
  detects: 'Future tense ("will" and a verb), "we", "our", "let\'s", and "the user" for the reader.',
  notFlagged: '"We recommend". Text in quotes or bold. Code.',
  bad: "The API will return a 201.\nThe user should then turn on the toggle.",
  good: "The API returns a 201 status code.\nTurn on the toggle.",
  run(page, ctx, report) {
    const segs = pageSegments(page);
    eachPhrase(segs, ctx, ctx.config.lists.words("lists/first-person.txt"), (m, s) => {
      if (/^we$/i.test(m[0]) && /^\s+recommend/i.test(s.text.slice(m.index! + 2, m.index! + 14))) return;
      report(at(s, m.index!), `Write to the reader as "you": ${quote(m[0])}.`);
    });
    eachMatch(segs, ctx, /(?<![\p{L}'])will\s+(?!not\b)(\p{L}+)/giu, (m, s) => {
      report(at(s, m.index!), `Use the present tense: ${quote(m[0])}.`);
    });
  },
};

const BE = "(?:is|are|was|were|be|been|being|isn't|aren't|wasn't|weren't)";

export const passive: PageRule = {
  scope: "page",
  id: "NL-W001-2",
  check: "W1",
  area: "prose",
  severity: "suggestion",
  profiles: both,
  section: "4.2",
  title: "Active voice",
  detects: 'A form of "be" followed by a past participle: a regular -ed form or one from lists/irregular-participles.txt.',
  notFlagged: 'Participles that work as adjectives, from lists/participle-adjectives.txt ("is required", "is enabled"). Code, bold and quoted text.',
  bad: "The key is rotated by the owner.",
  good: "The owner rotates the key.",
  run(page, ctx, report) {
    const irregular = ctx.config.lists.words("lists/irregular-participles.txt").map((w) => w.toLowerCase());
    const adjectives = new Set(ctx.config.lists.words("lists/participle-adjectives.txt").map((w) => w.toLowerCase()));
    const participle = `(?:\\p{L}{2,}ed|${irregular.join("|")})`;
    const re = new RegExp(`(?<![\\p{L}'])${BE}\\s+(?:(?:not|also|then|now|automatically|only)\\s+)?(${participle})(?![\\p{L}])`, "giu");
    eachMatch(pageSegments(page), ctx, re, (m, s) => {
      if (adjectives.has(m[1].toLowerCase())) return;
      report(at(s, m.index!), `Possible passive voice: ${quote(m[0])}. Say who does what.`);
    });
  },
};

const ACRONYM = /^[\p{Lu}\d]{2,}s?$/u;
const SMALL_WORDS = new Set(["a", "an", "and", "as", "at", "but", "by", "for", "from", "in", "into", "of", "on", "or", "the", "to", "vs", "with"]);

export const headingCase: PageRule = {
  scope: "page",
  id: "NL-T003-3",
  check: "T3",
  area: "prose",
  severity: "suggestion",
  profiles: both,
  section: "5.1",
  title: "Headings in sentence case",
  detects:
    "A heading or page title in title case: two or more words after the first start with a capital, or every word after the first does. Acronyms and names from vocab/accept.txt, product_name and terms.yaml do not count.",
  notFlagged: 'One capitalized name ("Connect to Snowflake"). Words after a colon. Code, and words with capitals inside (GitHub, iOS).',
  bad: "## Set Up Your Account\nRotate API Keys",
  good: "## Set up your account\nRotate API keys",
  run(page, ctx, report) {
    const names = new Set<string>();
    for (const entry of ctx.config.lists.words("vocab/accept.txt")) for (const w of entry.split(/\s+/)) names.add(w);
    for (const w of ctx.config.productName.split(/\s+/)) if (w) names.add(w);
    const vocab = ctx.config.lists.yaml<{ preferred?: Record<string, unknown> }>("vocab/terms.yaml");
    for (const term of Object.keys(vocab?.preferred ?? {})) for (const w of term.split(/\s+/)) names.add(w);

    const check = (text: string, at: Position | undefined) => {
      const words = text.replace(/^.*:\s*/, (m) => m.split(/\s+/)[0] + " ").split(/\s+/).filter((w) => /^\p{L}/u.test(w));
      const tail = words.slice(1).map((w) => w.replace(/[^\p{L}\d'-]+$/u, ""));
      const cappedSmall = tail.filter((w) => SMALL_WORDS.has(w.toLowerCase()) && /^\p{Lu}/u.test(w) && !ACRONYM.test(w));
      const rest = tail.filter((w) => !SMALL_WORDS.has(w.toLowerCase()));
      const judged = rest.filter((w) => !ACRONYM.test(w) && !names.has(w) && !/\p{Ll}\p{Lu}/u.test(w) && !w.includes(OPAQUE));
      const capitals = [...cappedSmall, ...judged.filter((w) => /^\p{Lu}/u.test(w))];
      if (capitals.length >= 2 || (capitals.length >= 1 && capitals.length === judged.length && rest.length >= 2)) {
        report(at, `Use sentence case: capitalize only the first word and names (${capitals.map((c) => `"${c}"`).join(", ")}).`);
      }
    };

    const fmTitle = page.frontmatter.title;
    if (typeof fmTitle === "string") {
      const line = page.lines.findIndex((l) => /^title\s*:/.test(l));
      check(fmTitle, line >= 0 ? { line: line + 1, column: 1 } : { line: 1, column: 1 });
    }
    for (const s of pageSegments(page)) {
      if (s.kind === "heading" && s.text.trim() !== (typeof fmTitle === "string" ? fmTitle.trim() : "")) check(s.text, at(s, 0));
    }
  },
};

interface UiVerb {
  use: string;
  when?: string;
  except?: string[];
  except_keys?: boolean;
}

const KEY = /^\s+(?:the\s+)?(?:\*\*|`|<kbd>)?(?:Enter|Return|Tab|Esc|Escape|Space|Spacebar|Backspace|Delete|Del|Home|End|Ctrl|Control|Shift|Alt|Option|Cmd|Command|Fn|Up|Down|Left|Right|arrow|F\d{1,2}|[A-Z0-9])\b/;

export const uiVerbs: PageRule = {
  scope: "page",
  id: "NL-W002",
  check: "W2",
  area: "prose",
  severity: "warning",
  profiles: both,
  section: "5.6",
  title: "UI verbs follow the profile",
  detects:
    'Profile G: "click on", "hit", "check" and "uncheck" for checkboxes, "toggle" as a verb, "navigate to". Profile M: "click", "tap", "hit", "press" for buttons, "navigate to", "uncheck", "deselect", "enable" and "disable" for toggles, "type in". The lists are in lists/ui-verbs.yaml.',
  notFlagged: 'Code, bold and quoted text. "Press" with a key name. In profile M, "right-click" and "click with the mouse".',
  bad: "Click on the Share button.\nNavigate to the Settings page. (M)",
  good: "Click **Share**.\nGo to **Settings**. (M)",
  run(page, ctx, report) {
    const table = ctx.config.lists.yaml<Record<Profile, Record<string, UiVerb>>>("lists/ui-verbs.yaml");
    const verbs = table[ctx.config.profile] ?? {};
    const segs = pageSegments(page);
    for (const [word, rule] of Object.entries(verbs)) {
      eachMatch(segs, ctx, phrasePattern(word), (m, s) => {
        const after = s.text.slice(m.index! + m[0].length);
        const sentence = s.text.toLowerCase();
        if (rule.except?.some((e) => sentence.includes(e.toLowerCase()))) return;
        if (rule.except_keys && KEY.test(after)) return;
        const next = m.index! + m[0].length + (after.length - after.trimStart().length);
        const pressesControl = /^\s+(the\s+)?(\S+\s+){0,2}button\b/i.test(after) || s.strong.some((r) => r.start === next);
        if ((word === "press" || word === "hit") && !pressesControl) return;
        if (word === "navigate to" && /\bto\s*$/i.test(s.text.slice(Math.max(0, m.index! - 30), m.index!))) return;
        if (rule.when === "checkbox" && !/check\s?box/.test(sentence)) return;
        if (rule.when === "verb" && !/^\s+(the|on|off|it|this|that|between)\b/i.test(after)) return;
        if (rule.when === "toggle" && !/\b(toggle|switch)\b/.test(sentence)) return;
        report(at(s, m.index!), `Use "${rule.use}", not "${m[0]}" (profile ${ctx.config.profile} UI verbs).`);
      });
    }
  },
};

/** A variant may carry a note in parentheses, such as "login (verb)"; those need grammar and are skipped. */
function plainVariants(list: unknown): string[] {
  return (Array.isArray(list) ? list : []).filter((v): v is string => typeof v === "string" && !/[()]/.test(v));
}

export const terms: PageRule = {
  scope: "page",
  id: "NL-W003",
  check: "W3",
  area: "prose",
  severity: "warning",
  profiles: both,
  section: "7",
  title: "Preferred terms",
  detects: "A variant listed in vocab/terms.yaml, in prose or headings, matched without regard to case.",
  notFlagged: "Code, URLs, frontmatter, bold and quoted text, and the preferred term itself. Variants with a note in parentheses.",
  bad: "Log in with your SSO account.   (terms.yaml: sign in: [log in])",
  good: "Sign in with your SSO account.",
  run(page, ctx, report) {
    const vocab = ctx.config.lists.yaml<{ preferred?: Record<string, unknown> }>("vocab/terms.yaml");
    const segs = pageSegments(page);
    for (const [preferred, variants] of Object.entries(vocab?.preferred ?? {})) {
      for (const variant of plainVariants(variants)) {
        if (variant === preferred) continue;
        eachMatch(segs, ctx, phrasePattern(variant), (m, s) => {
          if (m[0] === preferred) return;
          report(at(s, m.index!), `Use "${preferred}", not "${m[0]}".`);
        });
      }
    }
  },
};

interface Banned {
  use: string;
  severity: "warning" | "suggestion";
}

function bannedFor(ctx: RuleContext, severity: Banned["severity"]): [string, Banned][] {
  const table = ctx.config.lists.yaml<Record<string, Record<string, Banned>>>("lists/banned.yaml");
  const entries = [...Object.entries(table.shared ?? {}), ...Object.entries(table[ctx.config.profile] ?? {})];
  return entries.filter(([, b]) => b.severity === severity);
}

/** "(delete), only" becomes 'delete it, or use "only"'; "(state the fact)" becomes "state the fact". */
function advice(use: string): string {
  return use
    .split(/,\s*(?![^(]*\))/)
    .map((part) => {
      const note = part.trim().match(/^\((.*)\)$/);
      if (note) return note[1] === "delete" ? "delete it" : note[1];
      return `use "${part.trim()}"`;
    })
    .join(", or ");
}

export const bannedWords: PageRule = {
  scope: "page",
  id: "NL-W004",
  check: "W4",
  area: "prose",
  severity: "warning",
  profiles: both,
  section: "7",
  title: "Words to avoid",
  detects: "Words and phrases from lists/banned.yaml (shared and the profile's own) and every entry in vocab/reject.txt.",
  notFlagged: 'Code, URLs, bold and quoted text, and words that contain a banned word ("adjust" for "just").',
  bad: "Please simply click Share.\nYou can utilize lists in order to group tasks. (M)",
  good: "Click **Share**.\nUse lists to group tasks.",
  run(page, ctx, report) {
    const segs = pageSegments(page);
    const banned = new Map(bannedFor(ctx, "warning"));
    eachPhrase(segs, ctx, [...banned.keys()], (m, s, word) => {
      report(at(s, m.index!), `Avoid "${m[0]}": ${advice(banned.get(word)!.use)}.`);
    });
    const rejected = new Map(ctx.config.lists.words("vocab/reject.txt").map((line) => line.split(/\s+#\s*/, 2) as [string, string | undefined]));
    eachPhrase(segs, ctx, [...rejected.keys()], (m, s, word) => {
      const reason = rejected.get(word);
      report(at(s, m.index!), reason ? `Avoid "${m[0]}": ${reason}.` : `Avoid "${m[0]}" (vocab/reject.txt).`);
    });
  },
};

export const cautionWords: PageRule = {
  scope: "page",
  id: "NL-W004-2",
  check: "W4",
  area: "prose",
  severity: "suggestion",
  profiles: both,
  section: "14.4",
  title: "Words to use with care",
  detects:
    'Avoid-list words with common valid uses: new, should, would, could, may, once, and in profile M since, "there is" and "there are" at the start of a sentence.',
  notFlagged: '"will", which NL-W001 reports. "may" on pages typed legal. Bold and quoted text, and code.',
  bad: "The new editor is in beta.\nYou should rotate keys every 90 days.",
  good: "Rotate keys every 90 days.",
  run(page, ctx, report) {
    const segs = pageSegments(page);
    const caution = new Map(bannedFor(ctx, "suggestion").filter(([word]) => word !== "will" && !(word === "may" && page.type === "legal")));
    eachPhrase(segs, ctx, [...caution.keys()], (m, s, word) => {
      if (/^there (is|are)$/.test(word) && !startsSentence(s.text, m.index!, ".!?")) return;
      report(at(s, m.index!), `"${m[0]}" is on the avoid list. Consider: ${advice(caution.get(word)!.use)}.`);
    });
  },
};

const EMOJI = /\p{Extended_Pictographic}/gu;

export const tone: PageRule = {
  scope: "page",
  id: "NL-W004-3",
  check: "W4",
  area: "prose",
  severity: "warning",
  profiles: both,
  section: "3.2",
  title: "No praise, emoji or exclamation marks",
  detects: "Exclamation marks in prose, emoji, and praise words from lists/praise.txt.",
  notFlagged: "Code, MDX comments, != and image syntax. Emoji and words inside bold or quoted UI labels.",
  bad: "Guests are super useful!",
  good: "Guests can comment on tasks.",
  run(page, ctx, report) {
    const segs = pageSegments(page);
    eachMatch(segs, ctx, /!(?!=)/g, (m, s) => report(at(s, m.index!), "Remove the exclamation mark."));
    eachMatch(segs, ctx, EMOJI, (m, s) => report(at(s, m.index!), `Remove the emoji ${m[0]}.`));
    eachPhrase(segs, ctx, ctx.config.lists.words("lists/praise.txt"), (m, s) => {
      report(at(s, m.index!), `Remove "${m[0]}". State what the product does instead of praising it.`);
    });
  },
};

export const sentenceLength: PageRule = {
  scope: "page",
  id: "NL-W005",
  check: "W5",
  area: "prose",
  severity: "suggestion",
  profiles: both,
  section: "4.3",
  title: "Short sentences",
  detects: "A sentence over 25 words (setting max_words). Also the page median, when it is over 12 words (setting median_words).",
  notFlagged: "Headings, tables and code. List items under four words. A URL or a code span counts as one word.",
  bad: "Customize the color of your organization's labels so that everyone on the team can see at a glance which project each task belongs to and when it is due.",
  good: "Set a label color for each project. Everyone on the team sees it on the task.",
  run(page, ctx, report) {
    const max = Number(ctx.options.max_words ?? 25);
    const medianMax = Number(ctx.options.median_words ?? 12);
    const abbreviations = new Set(ctx.config.lists.words("lists/abbreviations.txt").flatMap((a) => [a, a.toLowerCase()]));
    const counts: number[] = [];
    for (const s of pageSegments(page)) {
      if (s.kind !== "paragraph") continue;
      for (const sentence of sentences(s.text, abbreviations)) {
        if (sentence.words < 4) continue;
        counts.push(sentence.words);
        if (sentence.words > max) {
          report(at(s, sentence.start), `Sentence has ${sentence.words} words. Split it; the limit is ${max}.`);
        }
      }
    }
    if (counts.length >= 5) {
      const sorted = [...counts].sort((a, b) => a - b);
      const mid = sorted.length / 2;
      const median = sorted.length % 2 ? sorted[Math.floor(mid)] : (sorted[mid - 1] + sorted[mid]) / 2;
      if (median > medianMax) {
        report({ line: 1, column: 1 }, `Median sentence length is ${median} words. Aim for ${medianMax} or fewer.`);
      }
    }
  },
};

export const linkText: PageRule = {
  scope: "page",
  id: "NL-W006",
  also: [{ id: "NL-AC012", check: "AC12" }],
  check: "W6",
  area: "prose",
  severity: "warning",
  profiles: both,
  section: "5.12",
  title: "Link text names the destination",
  detects: 'Link text from lists/link-text.txt ("here", "click here", "this page", "read more" and others), or link text that is the URL itself.',
  notFlagged: 'Link text that holds one of these words with more ("the rate limits page"). Links in code.',
  bad: "See [here](https://example.com/api) for more.\nhttps://example.com/api",
  good: "For details, see [API reference](/api).",
  run(page, ctx, report) {
    const vague = new Set(ctx.config.lists.words("lists/link-text.txt").map((w) => w.toLowerCase()));
    visit(page.tree, "link", (link: Link) => {
      const text = toString(link).trim();
      const plain = text.toLowerCase().replace(/[.:!?]+$/, "");
      if (vague.has(plain)) {
        report(start(link), `Link text "${text}" does not say where it goes. Use the page or section title.`);
      } else if (text === link.url && /^(https?:\/\/|www\.)/i.test(text) && !link.children.some((c) => c.type === "inlineCode")) {
        report(start(link), `Link text is the URL. Use the page or section title instead.`);
      }
    });
  },
};

const OPENER_VERBS =
  /^(is|are|was|were|can|could|will|would|may|might|must|should|lets|allows|enables|has|have|does|do|means|makes|shows|gives|works|applies|includes|contains|helps|provides|returns|requires|sets|runs|creates|adds|removes|happens)\b/i;

export const pronounOpener: PageRule = {
  scope: "page",
  id: "NL-W007",
  also: [{ id: "NL-D008", check: "D8" }],
  check: "W7",
  area: "prose",
  severity: "suggestion",
  profiles: both,
  section: "14.2",
  title: "Sections name their subject",
  detects:
    'The first sentence after a heading starts with a pronoun from lists/pronoun-openers.txt (It, This, These, They), used on its own: "It", "They", or "This" and "These" followed by a verb.',
  notFlagged: '"This guide shows you how to". A pronoun followed by a noun ("This command lists").',
  bad: "## Stages\n\nIt lets you track them.",
  good: "## Stages\n\nA stage is a step in a project's workflow.",
  run(page, ctx, report) {
    const openers = new Set(ctx.config.lists.words("lists/pronoun-openers.txt").map((w) => w.toLowerCase()));
    const segs = pageSegments(page);
    segs.forEach((s, i) => {
      if (s.kind !== "paragraph" || i === 0 || segs[i - 1].kind !== "heading") return;
      const m = s.text.match(/^\s*(\p{L}+)\s+(\p{L}+)/u);
      if (!m || !openers.has(m[1].toLowerCase())) return;
      const word = m[1].toLowerCase();
      if (/^this guide shows/i.test(s.text.trim())) return;
      const standalone = word === "it" || word === "they" || OPENER_VERBS.test(m[2]);
      if (standalone) report(at(s, s.text.indexOf(m[1])), `Section opens with "${m[1]}". Name the subject in the first sentence.`);
    });
  },
};

export const dashes: PageRule = {
  scope: "page",
  id: "NL-S001",
  check: "S1",
  area: "prose",
  severity: "warning",
  profiles: both,
  section: "B",
  title: "No em or en dashes",
  detects: "An em dash, an en dash, or a hyphen with a space on each side used as a dash, when norma.yaml sets language.dashes: off (the default).",
  notFlagged: "Code, URLs, bold and quoted text. Hyphens. An en dash between two numbers (a range).",
  bad: "Customize the color of your labels — changes apply today.",
  good: "Customize the color of your labels. Changes apply today.",
  run(page, ctx, report) {
    const lang = (ctx.config.raw.language ?? {}) as { dashes?: unknown };
    if (lang.dashes === true || lang.dashes === "on") return;
    eachMatch(pageSegments(page), ctx, /[—–]|(?<=\S) -{1,2} (?=\S)/g, (m, s) => {
      const around = s.text.slice(Math.max(0, m.index! - 1), m.index! + 2);
      if (m[0] === "–" && /^\d–\d$/.test(around)) return;
      const offset = m[0].startsWith(" ") ? m.index! + 1 : m.index!;
      report(at(s, offset), "Remove the dash. Use a comma, a colon or a new sentence.");
    });
  },
};

const NUMERIC_DATE = /(?<![\d./-])(\d{1,2})([/.-])(\d{1,2})\2(\d{4}|\d{2})(?![\d/-]|\.\d)/g;

export const numericDates: PageRule = {
  scope: "page",
  id: "NL-S001-2",
  check: "S1",
  area: "prose",
  severity: "warning",
  profiles: both,
  section: "4.6",
  title: "Dates that read the same everywhere",
  detects: "An all-number date that readers in different countries read differently, such as 12/08/2026 or 08-12-2026.",
  notFlagged: "ISO dates (2026-12-08). Dates in code and frontmatter. Version numbers such as 1.12.26 (dotted forms need a four-digit year to count).",
  bad: "Changes apply on 12/08/2026.",
  good: "Changes apply on 8 December 2026.",
  run(page, ctx, report) {
    eachMatch(pageSegments(page), ctx, NUMERIC_DATE, (m, s) => {
      if (m[2] === "." && m[4].length !== 4) return;
      if (/v(ersion)?\s*$/i.test(s.text.slice(Math.max(0, m.index! - 30), m.index!))) return;
      if (Number(m[1]) > 31 || Number(m[3]) > 31) return;
      report(at(s, m.index!), `Date "${m[0]}" reads differently by country. Write the month as a word, such as 8 December 2026.`);
    });
  },
};

export const spellingLocale: PageRule = {
  scope: "page",
  id: "NL-S001-3",
  check: "S1",
  area: "prose",
  severity: "suggestion",
  profiles: both,
  section: "B.1",
  title: "One spelling locale",
  detects: "A word in the other locale's spelling, from lists/spelling-pairs.tsv, against language.spelling (en-US by default).",
  notFlagged: "Code, URLs, bold and quoted text, accept.txt entries. In en-GB, license, which is also the British verb.",
  bad: "Invite people to your organisation.   (spelling: en-US)",
  good: "Invite people to your organization.",
  run(page, ctx, report) {
    const lang = (ctx.config.raw.language ?? {}) as { spelling?: string };
    const locale = lang.spelling === "en-GB" ? "en-GB" : "en-US";
    const [header, ...rows] = ctx.config.lists.words("lists/spelling-pairs.tsv").map((r) => r.split(/\t/));
    const col = header.indexOf(locale);
    if (col < 0) return;
    const other = col === 0 ? 1 : 0;
    const stems = new Map<string, { wrong: string; right: string }>();
    for (const row of rows) {
      const [wrong, right] = [row[other], row[col]];
      if (!wrong || !right || (locale === "en-GB" && wrong === "license")) continue;
      stems.set(wrong.toLowerCase().replace(/e$/, ""), { wrong, right });
    }
    if (!stems.size) return;
    // Longest stem first, so "organiz" is tried before a shorter stem that starts the same way.
    const alternation = [...stems.keys()].sort((a, b) => b.length - a.length).join("|");
    const re = new RegExp(`(?<![\\p{L}])(${alternation})(e|es|ed|er|ers|ing|s|d|ation|ations)?(?![\\p{L}])`, "giu");
    eachMatch(pageSegments(page), ctx, re, (m, s) => {
      if (m[0] === m[0].toUpperCase()) return;
      const pair = stems.get(m[1].toLowerCase());
      if (pair) report(at(s, m.index!), `"${m[0]}" is ${header[other]} spelling. This site uses ${locale}: ${pair.right}.`);
    });
  },
};

const UNIT_AFTER =
  /^\s*(%|x\b|kb|mb|gb|tb|kib|mib|gib|ms|s\b|sec|secs|seconds?|minutes?|mins?|hours?|hrs?|h\b|days?|weeks?|months?|years?|px|pt|em|rem|°|cpu|cpus|vcpus?|cores?|gbps|mbps|am\b|pm\b)/i;
const LABEL_BEFORE = /(step|steps|section|chapter|part|version|v|page|phase|stage|item|level|line|column|tier|option|day|week|plan|figure|table|level|rule|http|ipv|node|python|js|es)\s*$/i;

export const smallNumbers: PageRule = {
  scope: "page",
  id: "NL-S001-4",
  check: "S1",
  area: "prose",
  severity: "suggestion",
  profiles: both,
  section: "14.4",
  title: "Numbers one to nine in words",
  detects: "A number from 1 to 9 written as a digit in running prose.",
  notFlagged:
    "Numbers with a unit (5 MB, 3 seconds), in tables, headings, numbered steps and code. Labels such as Step 3 or version 2. Sentences that hold another number.",
  bad: "You can add 3 owners.",
  good: "You can add three owners.\nUploads can be up to 5 MB.",
  run(page, ctx, report) {
    const words = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
    const abbreviations = new Set(ctx.config.lists.words("lists/abbreviations.txt"));
    for (const s of pageSegments(page)) {
      if (s.kind !== "paragraph" || s.inStep) continue;
      for (const sentence of sentences(s.text, abbreviations)) {
        const numbers = [...sentence.text.matchAll(/\d+/g)];
        if (numbers.length !== 1) continue;
        const m = sentence.text.match(/(?<![\p{L}\d.,$€£#:/-])([1-9])(?![\d.,:/-]|\p{L})/u);
        if (!m) continue;
        const offset = sentence.start + m.index!;
        if (s.isProtected(offset, offset + 1)) continue;
        if (UNIT_AFTER.test(sentence.text.slice(m.index! + 1))) continue;
        if (LABEL_BEFORE.test(sentence.text.slice(Math.max(0, m.index! - 30), m.index!))) continue;
        report(at(s, offset), `Write ${m[1]} as "${words[Number(m[1])]}" in running text.`);
      }
    }
  },
};

interface Positional {
  strong: RegExp[];
  weak: RegExp[];
}

function positional(ctx: RuleContext): Positional {
  const lines = ctx.config.lists.words("lists/positional-phrases.txt");
  const nouns = (lines.find((l) => l.startsWith("nouns:"))?.slice(6).trim().split(/\s+/) ?? []).join("|");
  const expand = (phrase: string) => {
    const body = phrase
      .trim()
      .split(/\s+/)
      .map((token) => (token === "{noun}" ? `(?:${nouns})` : phraseBody(token)))
      .join("\\s+");
    return new RegExp(`(?<![\\p{L}\\p{N}])${body}(?![\\p{L}\\p{N}])`, "giu");
  };
  const pick = (kind: string) => lines.filter((l) => l.startsWith(`${kind}:`)).map((l) => expand(l.slice(kind.length + 1).trim()));
  return { strong: pick("strong"), weak: pick("weak") };
}

export const positionalStrong: PageRule = {
  scope: "page",
  id: "NL-A002",
  check: "A2",
  area: "prose",
  severity: "warning",
  profiles: both,
  section: "10",
  title: "No references to place on the page",
  detects: 'Phrases from lists/positional-phrases.txt marked strong: "as mentioned above", "see below", "the table below", "the earlier section".',
  notFlagged: '"earlier" and "later" for versions. "below zero". Code, bold and quoted text.',
  bad: "As mentioned above, it works per project.\nSee the table below.",
  good: "Stages work per project. For limits, see [Stage limits](#stage-limits).",
  run(page, ctx, report) {
    const segs = pageSegments(page);
    for (const re of positional(ctx).strong) {
      eachMatch(segs, ctx, re, (m, s) => {
        report(at(s, m.index!), `${quote(m[0])} depends on where the reader is. Link to the section or name it.`);
      });
    }
  },
};

export const positionalWeak: PageRule = {
  scope: "page",
  id: "NL-A002-2",
  check: "A2",
  area: "prose",
  severity: "suggestion",
  profiles: both,
  section: "10",
  title: "Above and below",
  detects: '"above" or "below" on their own, where NL-A002 did not already report the phrase.',
  notFlagged: '"above" or "below" with a number or amount ("below 10 MB", "above 90%", "below zero").',
  bad: "The settings above apply to all projects.",
  good: "These settings apply to all projects.",
  run(page, ctx, report) {
    const segs = pageSegments(page);
    const strong = positional(ctx).strong;
    for (const re of positional(ctx).weak) {
      eachMatch(segs, ctx, re, (m, s) => {
        const after = s.text.slice(m.index! + m[0].length);
        if (/^\s*(\$|€|£)?\d|^\s+(zero|average|normal|the (limit|threshold|minimum|maximum))/i.test(after)) return;
        const covered = strong.some((r) =>
          [...s.text.matchAll(new RegExp(r.source, r.flags))].some((x) => m.index! >= x.index! && m.index! < x.index! + x[0].length),
        );
        if (covered) return;
        report(at(s, m.index!), `"${m[0]}" may point to a place on the page. Name or link what you mean.`);
      });
    }
  },
};

export const valueInImage: PageRule = {
  scope: "page",
  id: "NL-D009-2",
  check: "D9",
  area: "prose",
  severity: "suggestion",
  profiles: both,
  section: "14.2",
  title: "Values in the text, not only in images",
  detects: 'Phrases from lists/value-in-image-phrases.txt, such as "see the screenshot" or "as shown".',
  notFlagged: "Code, bold and quoted text.",
  bad: "See the screenshot for current limits.",
  good: "A workspace can have five API keys.",
  run(page, ctx, report: Report) {
    const segs = pageSegments(page);
    eachPhrase(segs, ctx, ctx.config.lists.words("lists/value-in-image-phrases.txt"), (m, s) => {
      report(at(s, m.index!), "State the value in the text. Readers who can't see the image, and AI tools, miss it.");
    });
  },
};

export const aiTells: PageRule = {
  scope: "page",
  id: "NL-W004-4",
  check: "W4",
  area: "prose",
  severity: "suggestion",
  profiles: both,
  section: "3.2",
  title: "No phrases that read as machine-written",
  detects: 'Phrases from lists/ai-tells.txt that make docs read as generated: "delve into", "it\'s important to note", "in today\'s fast-paced", "a testament to".',
  notFlagged: "Code, bold and quoted text. Edit the list to fit your docs.",
  bad: "It's important to note that webhooks let you delve into your events.",
  good: "Webhooks send each event to your server.",
  run(page, ctx, report) {
    const segs = pageSegments(page);
    eachPhrase(segs, ctx, ctx.config.lists.words("lists/ai-tells.txt"), (m, s) => {
      report(at(s, m.index!), `${quote(m[0])} reads as machine-written. Say the fact plainly.`);
    });
  },
};

export const repeatedWords: PageRule = {
  scope: "page",
  id: "NL-S001-8",
  check: "S1",
  area: "prose",
  severity: "warning",
  profiles: both,
  section: "4",
  title: "No repeated words",
  detects: 'The same word twice in a row, such as "the the", including across a line break.',
  notFlagged: 'Words in lists/allowed-repeats.txt ("that that", "had had"). Numbers. Code, bold and quoted text.',
  bad: "Copy the the key.",
  good: "Copy the key.",
  run(page, ctx, report) {
    const allowed = new Set(ctx.config.lists.words("lists/allowed-repeats.txt").map((w) => w.toLowerCase()));
    eachMatch(pageSegments(page), ctx, /(?<![\p{L}\p{N}'-])(\p{L}+)\s+\1(?![\p{L}\p{N}'-])/giu, (m, s) => {
      if (allowed.has(m[1].toLowerCase())) return;
      report(at(s, m.index!), `"${m[1]}" is repeated. Remove one.`);
    });
  },
};

export const proseRules: PageRule[] = [
  voice,
  passive,
  headingCase,
  uiVerbs,
  terms,
  bannedWords,
  cautionWords,
  tone,
  sentenceLength,
  linkText,
  pronounOpener,
  dashes,
  numericDates,
  spellingLocale,
  smallNumbers,
  positionalStrong,
  positionalWeak,
  valueInImage,
  aiTells,
  repeatedWords,
];

