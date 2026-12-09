import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Code, Heading } from "mdast";
import { toString } from "mdast-util-to-string";
import { visit } from "unist-util-visit";
import { indexRoutes } from "../routes.js";
import type { Page, Profile, RuleContext, SiteReport, SiteRule } from "../types.js";
import { toRel } from "../files.js";

const both: Profile[] = ["G", "M"];

interface LlmsSettings {
  enabled: "auto" | boolean;
  txt: string;
  full: string;
  fullEnabled: "auto" | boolean;
  basePath: string;
  order: "folders" | "none" | string[];
  pageMarker: RegExp;
  sourceLine: RegExp;
  includeOptional: boolean;
}

function settings(ctx: RuleContext): LlmsSettings {
  const raw = (ctx.config.raw.llms ?? {}) as Record<string, unknown>;
  const flag = (v: unknown): "auto" | boolean => (v === true || v === "on" ? true : v === false || v === "off" ? false : "auto");
  return {
    enabled: flag(raw.enabled),
    txt: String(raw.txt ?? "static/llms.txt"),
    full: String(raw.full ?? "static/llms-full.txt"),
    fullEnabled: raw.full_enabled === undefined ? "auto" : flag(raw.full_enabled),
    basePath: String(raw.base_url ?? raw.base_path ?? "/"),
    order: Array.isArray(raw.order) ? raw.order.map(String) : raw.order === "folders" ? "folders" : "none",
    pageMarker: new RegExp(String(raw.page_marker ?? "^# "), "m"),
    sourceLine: new RegExp(String(raw.source_line ?? "^Source: ")),
    includeOptional: raw.include_optional === true,
  };
}

interface Entry {
  title: string;
  url: string;
  description: string;
  section: string;
  optional: boolean;
  line: number;
}

interface LlmsTxt {
  file: string;
  lines: string[];
  entries: Entry[];
  problems: { line: number; message: string }[];
}

const cache = new WeakMap<RuleContext["config"], { txt: LlmsTxt | null | undefined; full: FullFile | null | undefined }>();

function state(ctx: RuleContext) {
  let s = cache.get(ctx.config);
  if (!s) {
    s = { txt: undefined, full: undefined };
    cache.set(ctx.config, s);
  }
  return s;
}

/** Reads llms.txt. Returns null when the file is absent. */
function readTxt(ctx: RuleContext): LlmsTxt | null {
  const s = state(ctx);
  if (s.txt !== undefined) return s.txt;
  const path = join(ctx.config.root, settings(ctx).txt);
  if (!existsSync(path)) return (s.txt = null);
  const lines = readFileSync(path, "utf8").replace(/^﻿/, "").split(/\r?\n/);
  const entries: Entry[] = [];
  const problems: { line: number; message: string }[] = [];
  let section = "";
  let h1 = 0;
  let inFence = false;
  lines.forEach((raw, i) => {
    const line = raw.trimEnd();
    if (/^(`{3,}|~{3,})/.test(line)) inFence = !inFence;
    if (inFence || !line.trim()) return;
    if (/^# /.test(line)) {
      h1++;
      if (h1 > 1) problems.push({ line: i + 1, message: "has more than one H1. Use one H1 with the site name." });
      return;
    }
    if (/^## /.test(line)) {
      section = line.slice(3).trim();
      return;
    }
    if (/^>/.test(line) || /^#{3,} /.test(line)) return;
    const item = line.match(/^\s*[-*]\s+\[([^\]]+)\]\(([^)\s]+)\)\s*(?::\s*(.*))?$/);
    if (item) {
      entries.push({ title: item[1], url: item[2], description: (item[3] ?? "").trim(), section, optional: section.toLowerCase() === "optional", line: i + 1 });
    } else if (/^\s*[-*]\s+/.test(line)) {
      problems.push({ line: i + 1, message: 'has a list item that is not in the form "- [Title](url): description".' });
    } else if (!section) {
      // Free text between the summary and the first section is allowed.
    }
  });
  if (h1 === 0) problems.unshift({ line: 1, message: "has no H1. Start it with \"# <site name>\"." });
  return (s.txt = { file: toRel(ctx.config.root, path), lines, entries, problems });
}

interface FullPage {
  title: string;
  url: string | null;
  start: number;
  end: number;
  body: string[];
}

interface FullFile {
  file: string;
  lines: string[];
  pages: FullPage[];
}

function readFull(ctx: RuleContext): FullFile | null {
  const s = state(ctx);
  if (s.full !== undefined) return s.full;
  const st = settings(ctx);
  const path = join(ctx.config.root, st.full);
  if (!existsSync(path)) return (s.full = null);
  const lines = readFileSync(path, "utf8").replace(/^﻿/, "").split(/\r?\n/);
  const pages: FullPage[] = [];
  let inFence = false;
  let fence = "";
  lines.forEach((line, i) => {
    const f = line.match(/^\s*(`{3,}|~{3,})/);
    if (f) {
      if (!inFence) {
        inFence = true;
        fence = f[1];
      } else if (f[1][0] === fence[0] && f[1].length >= fence.length && line.trim() === f[1]) inFence = false;
    }
    if (inFence || !st.pageMarker.test(line)) return;
    if (pages.length) pages[pages.length - 1].end = i;
    const next = lines.slice(i + 1, i + 4).find((l) => l.trim());
    const source = next && st.sourceLine.test(next) ? next.replace(st.sourceLine, "").trim() : null;
    pages.push({ title: line.replace(/^#+\s*/, "").trim(), url: source, start: i + 1, end: lines.length, body: [] });
  });
  for (const p of pages) p.body = lines.slice(p.start, p.end);
  return (s.full = { file: toRel(ctx.config.root, path), lines, pages });
}

function active(ctx: RuleContext): boolean {
  const st = settings(ctx);
  if (st.enabled === false) return false;
  return st.enabled === true || readTxt(ctx) !== null;
}

function fullActive(ctx: RuleContext): boolean {
  const st = settings(ctx);
  if (st.enabled === false || st.fullEnabled === false) return false;
  if (st.fullEnabled === true) return true;
  return readFull(ctx) !== null;
}

const listed = (ctx: RuleContext) => readTxt(ctx)?.entries.filter((e) => !e.optional || settings(ctx).includeOptional) ?? [];

function pageFor(ctx: RuleContext, pages: Page[], url: string): Page | undefined {
  const docsDir = String(ctx.config.raw.docs_dir ?? "").replace(/^\.?\/*|\/+$/g, "");
  return indexRoutes(pages, docsDir, settings(ctx).basePath).find(url);
}

export const llmsTxtValid: SiteRule = {
  scope: "site",
  id: "NL-LLM001",
  check: "D11",
  area: "llms",
  severity: "error",
  profiles: both,
  section: "23.5",
  title: "llms.txt exists and parses",
  detects:
    'llms.txt missing when llms.enabled is true, or a file that does not follow the format: one H1, an optional > summary, H2 sections, and entries written "- [Title](url): description".',
  notFlagged: "Sites with no llms.txt when llms.enabled is auto (the default). Point llms.txt at a built file to check a generated one.",
  bad: "# Acme\n- Webhooks: /docs/webhooks",
  good: "# Acme\n\n> Docs for the Acme API.\n\n## Guides\n\n- [Webhooks](/docs/webhooks): Receive events from Acme.",
  run(_pages, ctx, report) {
    if (!active(ctx)) return;
    const txt = readTxt(ctx);
    if (!txt) {
      report(null, undefined, `llms.txt not found at ${settings(ctx).txt}. Create it, or set llms.txt in norma.yaml to where it is built.`);
      return;
    }
    for (const p of txt.problems) report(txt.file, { line: p.line, column: 1 }, `llms.txt ${p.message}`);
    if (!txt.entries.length) report(txt.file, { line: 1, column: 1 }, "llms.txt lists no pages.");
  },
};

export const llmsDeadEntries: SiteRule = {
  scope: "site",
  id: "NL-LLM002",
  check: "D11",
  area: "llms",
  severity: "warning",
  profiles: both,
  section: "23.5",
  title: "llms.txt entries point to pages",
  detects: "An llms.txt entry whose URL matches no page among the files checked, after removing the site address and llms.base_url.",
  notFlagged: "Entries in the Optional section that point to other sites.",
  bad: "- [Old setup](/docs/old-setup): ...   (page deleted)",
  good: "- [Set up](/docs/setup): ...",
  run(pages, ctx, report) {
    if (!active(ctx)) return;
    const txt = readTxt(ctx);
    if (!txt) return;
    for (const e of txt.entries) {
      if (e.optional && /^[a-z]+:\/\//i.test(e.url)) continue;
      if (!pageFor(ctx, pages, e.url)) report(txt.file, { line: e.line, column: 1 }, `llms.txt links to ${e.url}, which is not a page. Remove the entry or fix the URL.`);
    }
  },
};

/** Expected position of a page: folder tree depth first, index first, then sidebar_position or order, then name. */
function folderKey(page: Page): string[] {
  const parts = page.rel.replace(/\.(md|mdx)$/i, "").split("/");
  const name = parts.pop()!;
  const pos = Number(page.frontmatter.sidebar_position ?? page.frontmatter.order ?? NaN);
  const own = /^(index|README)$/i.test(name) ? "0" : `1${Number.isFinite(pos) ? String(pos).padStart(6, "0") : "999999"}${name.toLowerCase()}`;
  return [...parts.map((p) => `1${p.toLowerCase()}`), own];
}

function compareKeys(a: string[], b: string[]): number {
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    if (a[i] !== b[i]) {
      // A page file sorts before the subfolders at the same level.
      const aFile = i === a.length - 1;
      const bFile = i === b.length - 1;
      if (aFile !== bFile) return aFile ? -1 : 1;
      return a[i] < b[i] ? -1 : 1;
    }
  }
  return a.length - b.length;
}

export const llmsOrder: SiteRule = {
  scope: "site",
  id: "NL-LLM003",
  check: "NV17",
  area: "llms",
  severity: "warning",
  profiles: both,
  section: "23.5",
  title: "llms.txt follows the docs order",
  detects:
    "llms.txt entries out of order, when llms.order is set. With llms.order: folders, pages follow the folder tree: index first, then sidebar_position or order, then file name. Or set llms.order to a list of paths in order.",
  notFlagged: "Sites that do not set llms.order: generated files such as Mintlify's follow the navigation, which this rule does not read. Entries in the Optional section.",
  bad: "Reference listed before Get started.",
  good: "Get started, then guides, then reference, as in the docs folders.",
  run(pages, ctx, report) {
    if (!active(ctx)) return;
    const txt = readTxt(ctx);
    const st = settings(ctx);
    if (!txt || st.order === "none") return;
    const items = listed(ctx)
      .filter((e) => !e.optional)
      .map((e) => ({ e, page: pageFor(ctx, pages, e.url) }))
      .filter((x): x is { e: Entry; page: Page } => !!x.page);
    const rank = (p: Page): string[] => {
      if (st.order === "folders") return folderKey(p);
      const i = (st.order as string[]).findIndex((pattern) => p.rel === pattern || p.rel.startsWith(pattern.replace(/\*+.*$/, "")));
      return [String(i < 0 ? 99999 : i).padStart(5, "0"), ...folderKey(p)];
    };
    let reported = 0;
    for (let i = 1; i < items.length && reported < 10; i++) {
      if (compareKeys(rank(items[i - 1].page), rank(items[i].page)) > 0) {
        report(txt.file, { line: items[i].e.line, column: 1 }, `llms.txt lists "${items[i - 1].e.title}" before "${items[i].e.title}". The docs order puts "${items[i].e.title}" first.`);
        reported++;
      }
    }
  },
};

export const llmsCoverage: SiteRule = {
  scope: "site",
  id: "NL-D011",
  check: "D11",
  area: "llms",
  severity: "warning",
  profiles: both,
  section: "23.5",
  title: "Every page is in llms.txt with a description",
  detects: "A page that llms.txt does not list, or lists with no description.",
  notFlagged: "Pages in .norma/ignore.txt. Sites with no llms.txt when llms.enabled is auto.",
  bad: "guides/rotate-keys.md missing from llms.txt",
  good: "- [Rotate API keys](/guides/rotate-keys): Replace a key without downtime.",
  run(pages, ctx, report) {
    if (!active(ctx)) return;
    const txt = readTxt(ctx);
    if (!txt) return;
    const byPage = new Map<Page, Entry>();
    for (const e of txt.entries) {
      const p = pageFor(ctx, pages, e.url);
      if (p && !byPage.has(p)) byPage.set(p, e);
    }
    for (const page of pages) {
      const e = byPage.get(page);
      if (!e) report(page.rel, { line: 1, column: 1 }, "Page is not listed in llms.txt. Add it, or add it to .norma/ignore.txt if it should stay out.");
      else if (!e.description) report(txt.file, { line: e.line, column: 1 }, `llms.txt lists "${e.title}" with no description. Add ": <one sentence>" after the link.`);
    }
  },
};

export const llmsFullExists: SiteRule = {
  scope: "site",
  id: "NL-LLM010",
  check: "D10",
  area: "llms",
  severity: "error",
  profiles: both,
  section: "23.5",
  title: "llms-full.txt exists",
  detects: "llms-full.txt missing at llms.full when llms.full_enabled is true.",
  notFlagged: "Sites that do not publish llms-full.txt (full_enabled: auto or false).",
  bad: "llms.txt present, llms-full.txt missing, full_enabled: true",
  good: "Both files built together.",
  run(_pages, ctx, report) {
    if (!fullActive(ctx) || readFull(ctx)) return;
    report(null, undefined, `llms-full.txt not found at ${settings(ctx).full}. Build it, or set llms.full in norma.yaml.`);
  },
};

const sameUrl = (ctx: RuleContext, pages: Page[], a: string) => pageFor(ctx, pages, a);

function fullPageFor(ctx: RuleContext, pages: Page[], fp: FullPage): Page | undefined {
  if (fp.url) return sameUrl(ctx, pages, fp.url);
  return pages.find((p) => p.title && p.title.toLowerCase() === fp.title.toLowerCase());
}

export const llmsSamePages: SiteRule = {
  scope: "site",
  id: "NL-LLM011",
  check: "D11",
  area: "llms",
  severity: "error",
  profiles: both,
  section: "23.5",
  title: "llms.txt and llms-full.txt list the same pages",
  detects:
    'A page in one file and not the other. Pages in llms-full.txt start at llms.page_marker (an H1 by default), with an optional "Source: <url>" line under it.',
  notFlagged: "Entries in the llms.txt Optional section, unless llms.include_optional is true.",
  bad: "llms.txt lists 42 pages; llms-full.txt holds 40.",
  good: "Both built from the same page list.",
  run(pages, ctx, report) {
    if (!fullActive(ctx)) return;
    const txt = readTxt(ctx);
    const full = readFull(ctx);
    if (!txt || !full) return;
    const inTxt = new Map<Page, Entry>();
    for (const e of listed(ctx)) {
      const p = pageFor(ctx, pages, e.url);
      if (p) inTxt.set(p, e);
    }
    const inFull = new Map<Page, FullPage>();
    for (const fp of full.pages) {
      const p = fullPageFor(ctx, pages, fp);
      if (p) inFull.set(p, fp);
    }
    for (const [p, e] of inTxt) if (!inFull.has(p)) report(full.file, { line: 1, column: 1 }, `"${e.title}" is in llms.txt but not in llms-full.txt.`);
    for (const [p, fp] of inFull) if (!inTxt.has(p)) report(full.file, { line: fp.start, column: 1 }, `"${fp.title}" is in llms-full.txt but not in llms.txt.`);
  },
};

export const llmsFullOrder: SiteRule = {
  scope: "site",
  id: "NL-LLM012",
  check: "NV17",
  area: "llms",
  severity: "warning",
  profiles: both,
  section: "23.5",
  title: "llms-full.txt follows llms.txt order",
  detects: "Pages in llms-full.txt in a different order from llms.txt.",
  notFlagged: "Pages that are only in one of the files (NL-LLM011 reports them).",
  bad: "llms.txt: Setup, Webhooks. llms-full.txt: Webhooks, Setup.",
  good: "Same order in both.",
  run(pages, ctx, report) {
    if (!fullActive(ctx)) return;
    const txt = readTxt(ctx);
    const full = readFull(ctx);
    if (!txt || !full) return;
    const order = new Map<Page, number>();
    listed(ctx).forEach((e, i) => {
      const p = pageFor(ctx, pages, e.url);
      if (p && !order.has(p)) order.set(p, i);
    });
    const seq = full.pages.map((fp) => ({ fp, i: order.get(fullPageFor(ctx, pages, fp)!) })).filter((x) => x.i !== undefined);
    let reported = 0;
    for (let k = 1; k < seq.length && reported < 10; k++) {
      if (seq[k].i! < seq[k - 1].i!) {
        report(full.file, { line: seq[k].fp.start, column: 1 }, `llms-full.txt has "${seq[k - 1].fp.title}" before "${seq[k].fp.title}"; llms.txt has them the other way.`);
        reported++;
      }
    }
  },
};

const squash = (s: string) => s.toLowerCase().replace(/[`*_\\]/g, "").replace(/\s+/g, " ").trim();

export const llmsFullComplete: SiteRule = {
  scope: "site",
  id: "NL-LLM013",
  check: "D10",
  area: "llms",
  severity: "warning",
  profiles: both,
  section: "23.5",
  title: "llms-full.txt holds each page in full",
  detects: "A page in llms-full.txt that is missing a heading or a code block from its source file, or has them in a different order.",
  notFlagged: "Differences in spacing and Markdown escaping. Frontmatter, imports and component tags, which are not page text.",
  bad: "The Verify section of rotate-keys.md is missing from llms-full.txt.",
  good: "Every heading and code block of the source, in order.",
  run(pages, ctx, report) {
    if (!fullActive(ctx)) return;
    const full = readFull(ctx);
    if (!full) return;
    for (const fp of full.pages) {
      const page = fullPageFor(ctx, pages, fp);
      if (!page) continue;
      const body = squash(fp.body.join("\n"));
      const missing: string[] = [];
      let cursor = 0;
      let outOfOrder = false;
      visit(page.tree, (node) => {
        let probe: string | null = null;
        let label = "";
        if (node.type === "heading" && (node as Heading).depth > 1) {
          probe = squash(toString(node as Heading));
          label = `heading "${toString(node as Heading).trim()}"`;
        } else if (node.type === "code") {
          const first = (node as Code).value.split("\n").find((l) => l.trim());
          if (first) {
            probe = squash(first);
            label = `code block starting "${first.trim().slice(0, 40)}"`;
          }
        }
        if (!probe) return;
        const at = body.indexOf(probe, cursor);
        if (at >= 0) {
          cursor = at + probe.length;
          return;
        }
        if (body.includes(probe)) outOfOrder = true;
        else missing.push(label);
      });
      if (missing.length) {
        report(full.file, { line: fp.start, column: 1 }, `"${fp.title}" in llms-full.txt is missing ${missing.slice(0, 3).join(", ")}${missing.length > 3 ? ` and ${missing.length - 3} more` : ""} from ${page.rel}.`);
      } else if (outOfOrder) {
        report(full.file, { line: fp.start, column: 1 }, `"${fp.title}" in llms-full.txt has its sections in a different order from ${page.rel}.`);
      }
    }
  },
};

function lastText(lines: string[]): { text: string; line: number } | null {
  let inFence = false;
  let last: { text: string; line: number } | null = null;
  lines.forEach((l, i) => {
    if (/^\s*(`{3,}|~{3,})/.test(l)) {
      inFence = !inFence;
      last = { text: l, line: i };
      return;
    }
    if (l.trim()) last = { text: inFence ? "" : l, line: i };
  });
  return last;
}

const ENDS_CLEANLY = /([.!?:;)"'`*\]>|]|\d)\s*$/;
const BLOCK_LINE = /^\s*([-*+]|\d+[.)]|#|\||>|<|`{3,}|~{3,}|!\[)/;

export const llmsTruncation: SiteRule = {
  scope: "site",
  id: "NL-LLM014",
  check: "D10",
  area: "llms",
  severity: "error",
  profiles: both,
  section: "23.5",
  title: "Nothing in llms-full.txt is cut off",
  detects:
    'A page in llms-full.txt that ends mid-sentence when its source does not, or a truncation marker from lists/truncation-markers.txt ("[truncated]", "Content truncated", "..." alone on a line).',
  notFlagged: '"..." inside code. Pages whose source also ends without a full stop, such as a list or table.',
  bad: "...Keys expire after 90 da",
  good: "...Keys expire after 90 days.",
  run(pages, ctx, report) {
    if (!fullActive(ctx)) return;
    const full = readFull(ctx);
    if (!full) return;
    const markers = ctx.config.lists.words("lists/truncation-markers.txt").map((m) => m.toLowerCase());
    let inFence = false;
    full.lines.forEach((l, i) => {
      if (/^\s*(`{3,}|~{3,})/.test(l)) inFence = !inFence;
      const t = l.trim().toLowerCase();
      if (!inFence && t && markers.some((m) => (m === "..." ? t === "..." || t === "…" : t.includes(m)))) {
        report(full.file, { line: i + 1, column: 1 }, `llms-full.txt has a truncation marker: "${l.trim()}".`);
      }
    });
    for (const fp of full.pages) {
      const end = lastText(fp.body);
      if (!end || !end.text || BLOCK_LINE.test(end.text) || ENDS_CLEANLY.test(end.text)) continue;
      const page = fullPageFor(ctx, pages, fp);
      const srcEnd = page ? lastText(page.lines) : null;
      if (srcEnd && srcEnd.text && !ENDS_CLEANLY.test(srcEnd.text) && !BLOCK_LINE.test(srcEnd.text)) continue;
      report(full.file, { line: fp.start + end.line + 1, column: 1 }, `"${fp.title}" ends mid-sentence in llms-full.txt: "${end.text.trim().slice(-40)}". It may be cut off.`);
    }
  },
};

const MDX_LEFTOVER = /^(import|export)\s|<[A-Z][A-Za-z0-9.]*[\s/>]|<\/[A-Z][A-Za-z0-9.]*>|\{\/\*|className=|style=\{|\{[a-zA-Z_$][\w.$]*\}/;

export const llmsLeftoverMdx: SiteRule = {
  scope: "site",
  id: "NL-LLM015",
  check: "D10",
  area: "llms",
  severity: "warning",
  profiles: both,
  section: "23.5",
  title: "No leftover MDX in the llms files",
  detects: "Outside code, in llms.txt or llms-full.txt: import or export lines, component tags such as <Tabs> or <Card>, MDX comments, className= or style= attributes, and {expressions}.",
  notFlagged: "The same text inside code blocks or inline code. Lowercase HTML such as <br> or <details>.",
  bad: "<Tabs>\n<TabItem value=\"npm\">",
  good: "The tab content as plain Markdown.",
  run(_pages, ctx, report) {
    const files = [active(ctx) ? readTxt(ctx) : null, fullActive(ctx) ? readFull(ctx) : null];
    for (const f of files) {
      if (!f) continue;
      let inFence = false;
      let reported = 0;
      f.lines.forEach((l, i) => {
        if (/^\s*(`{3,}|~{3,})/.test(l)) {
          inFence = !inFence;
          return;
        }
        if (inFence || reported >= 20) return;
        const outsideCode = l.replace(/`[^`]*`/g, "");
        const m = outsideCode.match(MDX_LEFTOVER);
        if (m) {
          report(f.file, { line: i + 1, column: outsideCode.indexOf(m[0]) + 1 }, `Leftover MDX: "${m[0].trim()}". The llms files should hold plain Markdown.`);
          reported++;
        }
      });
    }
  },
};

export const llmsFences: SiteRule = {
  scope: "site",
  id: "NL-LLM016",
  check: "D10",
  area: "llms",
  severity: "error",
  profiles: both,
  section: "23.5",
  title: "Code fences in llms-full.txt are closed",
  detects: "A code fence in llms-full.txt that is not closed before the next page starts or the file ends.",
  notFlagged: "Fences that close with the same or a longer fence.",
  bad: "```sh\nnpm install acme\n# Next page",
  good: "```sh\nnpm install acme\n```",
  run(_pages, ctx, report) {
    if (!fullActive(ctx)) return;
    const full = readFull(ctx);
    if (!full) return;
    const st = settings(ctx);
    let open: { line: number; fence: string } | null = null;
    full.lines.forEach((l, i) => {
      const f = l.match(/^\s*(`{3,}|~{3,})/);
      if (open && st.pageMarker.test(l) && !f) {
        // A page marker inside an open fence is how unclosed fences show up when pages are joined.
        report(full.file, { line: open.line, column: 1 }, `Code fence opened at line ${open.line} is not closed before the next page.`);
        open = null;
        return;
      }
      if (!f) return;
      if (!open) open = { line: i + 1, fence: f[1] };
      else if (f[1][0] === open.fence[0] && f[1].length >= open.fence.length && l.trim() === f[1]) open = null;
    });
    if (open) report(full.file, { line: (open as { line: number }).line, column: 1 }, `Code fence opened at line ${(open as { line: number }).line} is never closed.`);
  },
};

export const llmsRules: SiteRule[] = [
  llmsTxtValid,
  llmsDeadEntries,
  llmsOrder,
  llmsCoverage,
  llmsFullExists,
  llmsSamePages,
  llmsFullOrder,
  llmsFullComplete,
  llmsTruncation,
  llmsLeftoverMdx,
  llmsFences,
];

export type { SiteReport };
