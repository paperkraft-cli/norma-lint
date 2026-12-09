import type { Nodes, Parent, Text } from "mdast";
import type { Node } from "unist";
import { visitParents } from "unist-util-visit-parents";
import type { Page, Position } from "./types.js";

/** Stands in for inline code, expressions and math, so they count as one word and match no word list. */
export const OPAQUE = "\uE000";

export type SegmentKind = "paragraph" | "heading" | "cell";

interface Piece {
  start: number;
  length: number;
  node: Node;
  /** The text node's value, when the piece is text. Opaque pieces map to the node start. */
  value?: string;
  offset?: number;
}

export interface Range {
  start: number;
  end: number;
}

/** The readable text of one block, with a map back to the source. */
export class Segment {
  text = "";
  pieces: Piece[] = [];
  /** Bold text, usually a UI label. */
  strong: Range[] = [];
  /** Text in straight or curly double quotes, usually a UI label or an error message. */
  quoted: Range[] = [];
  /** Link text, by link. */
  links: (Range & { url: string })[] = [];

  constructor(
    public kind: SegmentKind,
    public node: Nodes,
    public page: Page,
    /** Inside a numbered list item. */
    public inStep: boolean,
    /** Inside any list item. */
    public inList: boolean,
    /** The heading this block sits under, if any. */
    public depth: number | null,
  ) {}

  pos(offset: number): Position | undefined {
    const piece = this.pieces.find((p) => offset >= p.start && offset < p.start + Math.max(p.length, 1)) ?? this.pieces.at(-1);
    if (!piece?.node.position) return undefined;
    const at = piece.node.position.start;
    if (piece.value === undefined) return { line: at.line, column: at.column };
    const k = Math.min(offset - piece.start, piece.value.length);
    return textPosition(this.page.lines, at, piece.value, k);
  }

  isProtected(start: number, end: number, which: ("strong" | "quoted")[] = ["strong", "quoted"]): boolean {
    const ranges = which.flatMap((w) => this[w]);
    return ranges.some((r) => start < r.end && end > r.start);
  }
}

/**
 * Position of character `k` of a text node. A node that spans lines inside a list
 * or quote loses the line prefix in its value, so later lines are found in the source.
 */
function textPosition(lines: string[], at: { line: number; column: number }, value: string, k: number): Position {
  const before = value.slice(0, k);
  const breaks = before.split("\n").length - 1;
  if (breaks === 0) return { line: at.line, column: at.column + k };
  const line = at.line + breaks;
  const lastBreak = before.lastIndexOf("\n");
  const valueLine = value.slice(lastBreak + 1).split("\n")[0];
  const found = (lines[line - 1] ?? "").indexOf(valueLine);
  return { line, column: Math.max(found, 0) + (k - lastBreak - 1) + 1 };
}

const SKIP_INLINE = new Set(["html", "footnoteReference", "image", "imageReference"]);
const OPAQUE_INLINE = new Set(["inlineCode", "mdxTextExpression", "inlineMath"]);

function collect(segment: Segment, node: Nodes): void {
  if (node.type === "text") {
    const value = (node as Text).value;
    segment.pieces.push({ start: segment.text.length, length: value.length, node, value });
    segment.text += value;
    return;
  }
  if (OPAQUE_INLINE.has(node.type)) {
    segment.pieces.push({ start: segment.text.length, length: 1, node });
    segment.text += OPAQUE;
    return;
  }
  if (node.type === "break") {
    segment.text += " ";
    return;
  }
  if (SKIP_INLINE.has(node.type)) return;
  if (!("children" in node)) return;
  const from = segment.text.length;
  for (const child of (node as Parent).children) collect(segment, child as Nodes);
  const range = { start: from, end: segment.text.length };
  if (node.type === "strong") segment.strong.push(range);
  if (node.type === "link") segment.links.push({ ...range, url: node.url });
}

const QUOTES = /"[^"\n]{1,120}"|\u201C[^\u201D\n]{1,120}\u201D/g;

/** Paragraphs, headings and table cells of a page, in document order. Code and HTML blocks are not prose. */
export function segments(page: Page): Segment[] {
  const out: Segment[] = [];
  let depth: number | null = null;
  visitParents(page.tree, (node, ancestors) => {
    const kind: SegmentKind | null =
      node.type === "paragraph" ? "paragraph" : node.type === "heading" ? "heading" : node.type === "tableCell" ? "cell" : null;
    if (!kind) return;
    if (kind === "paragraph" && ancestors.some((a) => a.type === "tableCell")) return "skip";
    if (node.type === "heading") depth = node.depth;
    const items = ancestors.filter((a) => a.type === "listItem");
    const inStep = ancestors.some((a) => a.type === "list" && (a as { ordered?: boolean }).ordered === true);
    const segment = new Segment(kind, node as Nodes, page, inStep, items.length > 0, depth);
    collect(segment, node as Nodes);
    for (const m of segment.text.matchAll(QUOTES)) segment.quoted.push({ start: m.index!, end: m.index! + m[0].length });
    out.push(segment);
    return "skip";
  });
  return out;
}

const segmentCache = new WeakMap<Page, Segment[]>();

export function pageSegments(page: Page): Segment[] {
  let list = segmentCache.get(page);
  if (!list) {
    list = segments(page);
    segmentCache.set(page, list);
  }
  return list;
}

/**
 * A regular expression that finds a word or phrase from a list: case-insensitive,
 * whole words only, any run of spaces between words, straight or curly apostrophes.
 */
export function phraseBody(phrase: string): string {
  return phrase
    .trim()
    .split(/\s+/)
    .map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/'/g, "['\u2019]"))
    .join("\\s+");
}

export function phrasePattern(phrase: string): RegExp {
  const body = phraseBody(phrase);
  return new RegExp(`(?<![\\p{L}\\p{N}_'\u2019-])${body}(?![\\p{L}\\p{N}_-]|['\u2019]\\p{L})`, "giu");
}

/** How a matched phrase is looked up again: lower case, single spaces, straight apostrophes. */
export const phraseKey = (s: string) => s.toLowerCase().replace(/\s+/g, " ").replace(/\u2019/g, "'").trim();

/**
 * One pattern for a whole word list, so a list is one pass over the text and not one pass per entry.
 * Longer phrases come first, so "delves into" wins over "delve".
 */
export function phraseSetPattern(phrases: string[]): RegExp | null {
  const bodies = [...new Set(phrases.map((p) => p.trim()).filter(Boolean))].sort((a, b) => b.length - a.length).map(phraseBody);
  if (!bodies.length) return null;
  return new RegExp(`(?<![\\p{L}\\p{N}_'\u2019-])(?:${bodies.join("|")})(?![\\p{L}\\p{N}_-]|['\u2019]\\p{L})`, "giu");
}

/** True when `at` starts the text or follows a sentence end. Looks back a few characters only. */
export function startsSentence(text: string, at: number, ends = ".!?:"): boolean {
  let i = at - 1;
  while (i >= 0 && /\s/.test(text[i])) i--;
  return i < 0 || (i < at - 1 && ends.includes(text[i]));
}

export interface Sentence extends Range {
  text: string;
  words: number;
}

const WORD = /[\p{L}\p{N}\uE000][\p{L}\p{N}\uE000'\u2019._/:-]*/gu;

export function countWords(text: string): number {
  return text.match(WORD)?.length ?? 0;
}

/**
 * Splits at . ! or ? followed by a space and a capital, digit, quote or code, or at the end.
 * A known abbreviation or a single capital letter (an initial) before the full stop is not an end.
 */
export function sentences(text: string, abbreviations: Set<string>): Sentence[] {
  const out: Sentence[] = [];
  let start = 0;
  const END = /[.!?]+["'\u201D\u2019)]?(?=\s+["'\u201C(\p{Lu}\p{N}\uE000]|\s*$)/gu;
  for (const m of text.matchAll(END)) {
    const end = m.index! + m[0].length;
    const lastWord = text.slice(start, end).trim().split(/\s+/).at(-1) ?? "";
    if (m[0].startsWith(".") && (abbreviations.has(lastWord.toLowerCase()) || abbreviations.has(lastWord) || /^\p{Lu}\.$/u.test(lastWord))) {
      continue;
    }
    push(start, end);
    start = end;
  }
  push(start, text.length);
  return out;

  function push(from: number, to: number) {
    const raw = text.slice(from, to);
    const lead = raw.length - raw.trimStart().length;
    const body = raw.trim();
    if (!body) return;
    out.push({ start: from + lead, end: from + lead + body.length, text: body, words: countWords(body) });
  }
}
