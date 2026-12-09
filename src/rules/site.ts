import type { Heading, Link, List, Paragraph } from "mdast";
import { toString } from "mdast-util-to-string";
import picomatch from "picomatch";
import type { Node } from "unist";
import { visit } from "unist-util-visit";
import { pageSegments, phrasePattern } from "../prose.js";
import { indexRoutes, isPageLink, normalize, resolveLink } from "../routes.js";
import type { Page, Profile, RuleContext, SiteRule } from "../types.js";
import { isJsx, jsxAttr, start, type JsxElement } from "./util.js";

const both: Profile[] = ["G", "M"];
const docsDir = (ctx: RuleContext) => String(ctx.config.raw.docs_dir ?? "").replace(/^\.?\/*|\/+$/g, "");

function plural(n: number, one: string, many = `${one}s`) {
  return `${n} ${n === 1 ? one : many}`;
}

export const duplicates: SiteRule = {
  scope: "site",
  id: "NL-D001",
  check: "D1",
  area: "consistency",
  severity: "warning",
  profiles: both,
  section: "23.3",
  title: "Titles and descriptions are unique",
  detects: "Two or more pages with the same title, or the same description. Search results and AI tools cannot tell them apart.",
  notFlagged: "Pages in .norma/ignore.txt, such as versioned copies.",
  bad: "guides/keys.md and reference/keys.md both titled \"API keys\"",
  good: "\"Rotate an API key\" and \"API key reference\"",
  run(pages, _ctx, report) {
    for (const field of ["title", "description"] as const) {
      const seen = new Map<string, Page[]>();
      for (const p of pages) {
        const value = field === "title" ? p.title : typeof p.frontmatter.description === "string" ? p.frontmatter.description : null;
        if (!value?.trim()) continue;
        const key = value.trim().toLowerCase();
        seen.set(key, [...(seen.get(key) ?? []), p]);
      }
      for (const group of seen.values()) {
        if (group.length < 2) continue;
        for (const p of group) {
          const others = group.filter((o) => o !== p).map((o) => o.rel);
          const line = p.lines.findIndex((l) => new RegExp(`^${field}\\s*:`).test(l));
          report(p.rel, { line: line >= 0 ? line + 1 : 1, column: 1 }, `Same ${field} as ${others.join(", ")}. Make each page's ${field} say what is different about it.`);
        }
      }
    }
  },
};

interface Outlink {
  url: string;
  node: Node;
}

function outlinks(page: Page): Outlink[] {
  const out: Outlink[] = [];
  visit(page.tree, (node: Node) => {
    if (node.type === "link") out.push({ url: (node as Link).url, node });
    else if (isJsx(node)) {
      const href = jsxAttr(node as JsxElement, "href");
      if (href && typeof href.value === "string") out.push({ url: href.value, node });
    }
  });
  return out;
}

/** Docusaurus also resolves a file link such as "guides/x.mdx" from the docs root when it is not found next to the page. */
function fromRoot(url: string, index: ReturnType<typeof indexRoutes>) {
  return /\.mdx?([?#].*)?$/i.test(url) && !url.startsWith("/") ? index.find(url.replace(/^(\.\.?\/)+/, "")) : undefined;
}

export const brokenLinks: SiteRule = {
  scope: "site",
  id: "NL-X007-2",
  check: "X7",
  area: "consistency",
  severity: "warning",
  profiles: both,
  section: "26",
  title: "Internal links point to pages that exist",
  detects:
    "A link, or an href on a component such as <Card>, that points to a page of this site that is not among the files checked. Relative links resolve from the page's folder; absolute links from the site root (docs_dir and links.base_path in norma.yaml).",
  notFlagged: "Links to other sites, anchors on the same page, images and files. Pages that exist but are in ignore.txt count as existing.",
  bad: "See [Rotate a key](/guides/rotate-keys), after the page moved.",
  good: "See [Rotate a key](/guides/keys/rotate).",
  run(pages, ctx, report) {
    const links = (ctx.config.raw.links ?? {}) as { base_path?: string; ignore?: string[] };
    const index = indexRoutes(pages, docsDir(ctx), links.base_path ?? "");
    const skip = picomatch(links.ignore ?? [], { nocase: true });
    for (const page of pages) {
      for (const { url, node } of outlinks(page)) {
        if (!isPageLink(url)) continue;
        const target = resolveLink(page, docsDir(ctx), url);
        if (skip(normalize(target)) || index.find(target) || fromRoot(url, index)) continue;
        report(page.rel, start(node), `Link to "${url}" does not match any page. Fix the path, or add it to links.ignore in norma.yaml if it is served another way.`);
      }
    }
  },
};

export const orphans: SiteRule = {
  scope: "site",
  id: "NL-X007",
  check: "X7",
  area: "consistency",
  severity: "suggestion",
  profiles: both,
  section: "26",
  title: "Every page is linked from another page",
  detects: "A page that no other page links to in its body. Readers who arrive from search have no way on to it, and it may be forgotten.",
  notFlagged: "The home page, and pages listed in entry_pages in norma.yaml. Links from the sidebar are not read, so this rule is a suggestion.",
  bad: "guides/legacy-import.md, linked from nowhere",
  good: "Link to it from the page a reader would visit before it.",
  run(pages, ctx, report) {
    const links = (ctx.config.raw.links ?? {}) as { base_path?: string };
    const index = indexRoutes(pages, docsDir(ctx), links.base_path ?? "");
    const entry = picomatch(((ctx.config.raw.entry_pages ?? []) as string[]).map(String), { nocase: true });
    const linked = new Set<Page>();
    for (const page of pages) {
      for (const { url } of outlinks(page)) {
        if (!isPageLink(url)) continue;
        const target = index.find(resolveLink(page, docsDir(ctx), url)) ?? fromRoot(url, index);
        if (target && target !== page) linked.add(target);
      }
    }
    for (const page of pages) {
      const home = /(^|\/)(index|README)\.mdx?$/i.test(page.rel) && page.rel.split("/").length <= (docsDir(ctx) ? 2 : 1);
      if (linked.has(page) || home || entry(page.rel)) continue;
      report(page.rel, { line: 1, column: 1 }, "No other page links to this page. Link to it from a related page, or list it in entry_pages.");
    }
  },
};

function h2Sequence(page: Page): string[] {
  const out: string[] = [];
  visit(page.tree, "heading", (h: Heading) => {
    if (h.depth === 2) out.push(toString(h).trim());
  });
  return out;
}

function diff(expected: string[], actual: string[], optional: Set<string>): string | null {
  const norm = (s: string) => s.toLowerCase();
  const required = expected.filter((e) => !optional.has(norm(e)));
  const actualFiltered = actual.filter((a) => !norm(a).startsWith("optional:") && !optional.has(norm(a)));
  const missing = required.filter((e) => !actualFiltered.some((a) => norm(a) === norm(e)));
  const extra = actualFiltered.filter((a) => !expected.some((e) => norm(e) === norm(a)));
  const shared = actualFiltered.filter((a) => required.some((e) => norm(e) === norm(a)));
  const order = required.filter((e) => shared.some((a) => norm(a) === norm(e)));
  const parts: string[] = [];
  if (missing.length) parts.push(`missing ${missing.map((m) => `"${m}"`).join(", ")}`);
  if (extra.length) parts.push(`extra ${extra.map((m) => `"${m}"`).join(", ")}`);
  if (!missing.length && !extra.length && shared.map(norm).join("|") !== order.map(norm).join("|")) parts.push("sections in a different order");
  return parts.length ? parts.join("; ") : null;
}

interface ParallelGroup {
  name?: string;
  pages?: string[];
  sections?: string | string[];
  optional?: string[];
}

export const parallelGroups: SiteRule = {
  scope: "site",
  id: "NL-X005",
  check: "X5",
  area: "consistency",
  severity: "warning",
  profiles: both,
  section: "13.3",
  title: "Parallel pages share their sections",
  detects:
    "A page in a parallel_groups entry of norma.yaml whose h2 sections differ from the group's: an explicit section list, or the first page of the group (sections: from_first).",
  notFlagged: 'Pages outside parallel_groups. Sections listed as optional, and headings that start with "Optional:".',
  bad: "connectors/snowflake/setup.md has no \"Verify the connection\" section; the other connector setup pages do.",
  good: "Every connector setup page: Before you begin, Connect, Verify the connection, Next steps.",
  run(pages, ctx, report) {
    const groups = (ctx.config.raw.parallel_groups ?? []) as ParallelGroup[];
    for (const group of groups) {
      if (!group?.pages?.length) continue;
      const match = picomatch(group.pages, { nocase: true });
      const members = pages.filter((p) => match(p.rel)).sort((a, b) => a.rel.localeCompare(b.rel));
      if (members.length === 0 || (members.length < 2 && !Array.isArray(group.sections))) continue;
      const optional = new Set((group.optional ?? []).map((o) => o.toLowerCase()));
      const reference = Array.isArray(group.sections) ? group.sections : h2Sequence(members[0]);
      const source = Array.isArray(group.sections) ? "the group's section list" : members[0].rel;
      for (const page of members) {
        if (!Array.isArray(group.sections) && page === members[0]) continue;
        const d = diff(reference, h2Sequence(page), optional);
        if (d) report(page.rel, { line: 1, column: 1 }, `Sections differ from ${source} (group ${group.name ?? group.pages.join(", ")}): ${d}.`);
      }
    }
  },
};

export const siblingPages: SiteRule = {
  scope: "site",
  id: "NL-X005-3",
  check: "X5",
  area: "consistency",
  severity: "suggestion",
  profiles: both,
  section: "13.3",
  title: "Sibling pages of one type share their sections",
  detects:
    "When parallel_groups is not set: among three or more pages of the same type in one folder, a page whose h2 sections differ from the folder's most common set.",
  notFlagged: "Folders with fewer than three pages of a type, pages with no type, and sites that set parallel_groups.",
  bad: "Two of three how-to pages in guides/webhooks/ end with Verify and Next steps; the third has neither.",
  good: "All three share the template's sections.",
  run(pages, ctx, report) {
    if (((ctx.config.raw.parallel_groups ?? []) as unknown[]).length) return;
    const folders = new Map<string, Page[]>();
    for (const p of pages) {
      if (!p.type || p.type === "landing" || p.type === "overview") continue;
      const key = `${p.rel.split("/").slice(0, -1).join("/")}|${p.type}`;
      folders.set(key, [...(folders.get(key) ?? []), p]);
    }
    for (const [key, members] of folders) {
      if (members.length < 3) continue;
      const shapes = new Map<string, number>();
      for (const m of members) {
        const k = h2Sequence(m).map((s) => s.toLowerCase()).join("|");
        shapes.set(k, (shapes.get(k) ?? 0) + 1);
      }
      const [common, count] = [...shapes.entries()].sort((a, b) => b[1] - a[1])[0];
      if (count < 2 || !common) continue;
      const reference = members.find((m) => h2Sequence(m).map((s) => s.toLowerCase()).join("|") === common)!;
      for (const m of members) {
        const d = diff(h2Sequence(reference), h2Sequence(m), new Set());
        if (d) report(m.rel, { line: 1, column: 1 }, `Sections differ from the other ${m.type} pages in ${key.split("|")[0] || "the root folder"}, such as ${reference.rel}: ${d}.`);
      }
    }
  },
};

/** "API key", "api-key" and "apikey" all reduce to "apikey". */
const termKey = (s: string) => s.toLowerCase().replace(/[\s-]+/g, "");

export const termTotals: SiteRule = {
  scope: "site",
  id: "NL-X008",
  check: "X8",
  area: "consistency",
  severity: "warning",
  profiles: both,
  section: "7",
  title: "Preferred terms across the site",
  detects: "A summary for the site: how many pages use a variant that vocab/terms.yaml replaces, per term. Each use is reported on its page by NL-W003.",
  notFlagged: "Sites with no preferred terms.",
  bad: '"log in" on 12 pages   (terms.yaml: sign in: [log in])',
  good: '"sign in" on every page',
  run(pages, ctx, report) {
    const vocab = ctx.config.lists.yaml<{ preferred?: Record<string, unknown> }>("vocab/terms.yaml");
    for (const [preferred, variants] of Object.entries(vocab?.preferred ?? {})) {
      const plain = (Array.isArray(variants) ? variants : []).filter((v): v is string => typeof v === "string" && !/[()]/.test(v) && v !== preferred);
      if (!plain.length) continue;
      const using = pages.filter((p) => {
        const text = pageSegments(p).map((s) => s.text).join("\n");
        return plain.some((v) => [...text.matchAll(phrasePattern(v))].some((m) => m[0] !== preferred));
      });
      if (using.length) report(null, undefined, `${plural(using.length, "page")} use a variant of "${preferred}" (${plain.join(", ")}). See NL-W003 on each page.`);
    }
  },
};

export const termVariants: SiteRule = {
  scope: "site",
  id: "NL-X008-2",
  check: "X8",
  area: "consistency",
  severity: "suggestion",
  profiles: both,
  section: "7",
  title: "One spelling per term across pages",
  detects:
    'Two or more spellings of the same two-word term across the site that differ only in case, hyphen or space ("API key", "api key", "API-key"; "sign-in", "sign in"), each used at least twice, when the term is not in vocab/terms.yaml.',
  notFlagged:
    'Pairs listed as distinct in vocab/terms.yaml (setup and set up, login and log in). Terms at the start of a sentence, where a capital is expected. Headings, code, URLs, bold and quoted text.',
  bad: '"API key" on 9 pages, "api key" on 3, "API-key" on 2',
  good: '"API key" everywhere, or listed in terms.yaml',
  run(pages, ctx, report) {
    const vocab = ctx.config.lists.yaml<{ preferred?: Record<string, unknown>; distinct?: string[][] }>("vocab/terms.yaml");
    const configured = new Set<string>();
    for (const [p, vs] of Object.entries(vocab?.preferred ?? {})) {
      configured.add(termKey(p));
      for (const v of Array.isArray(vs) ? vs : []) if (typeof v === "string") configured.add(termKey(v.replace(/\s*\(.*\)/, "")));
    }
    const distinct = new Set((vocab?.distinct ?? []).map((pair) => pair.map(termKey).join("|")));
    const isDistinct = (a: string, b: string) => distinct.has(`${termKey(a)}|${termKey(b)}`) || distinct.has(`${termKey(b)}|${termKey(a)}`);

    type Use = { pages: Set<string>; file: string; at: ReturnType<ReturnType<typeof pageSegments>[number]["pos"]> };
    const forms = new Map<string, Map<string, Use>>();
    const add = (key: string, form: string, page: Page, at: Use["at"]) => {
      const bucket = forms.get(key) ?? new Map<string, Use>();
      const use = bucket.get(form) ?? { pages: new Set<string>(), file: page.rel, at };
      use.pages.add(page.rel);
      bucket.set(form, use);
      forms.set(key, bucket);
    };
    const PAIR = /(?<![\p{L}\p{N}_-])(\p{L}[\p{L}\p{N}]+)([ -])(\p{L}[\p{L}\p{N}]+)(?![\p{L}\p{N}_-])/gu;
    const WORD = /(?<![\p{L}\p{N}_-])\p{L}[\p{L}\p{N}]{4,}(?![\p{L}\p{N}_-])/gu;
    const small = new Set([
      ...ctx.config.lists.words("lists/stopwords.txt").map((w) => w.toLowerCase()),
      ..."a an and are as at be but by can for from has have in into is it its of on or that the their then this to was were will with you your".split(" "),
    ]);
    const isTerm = (a: string, b: string) => !small.has(a.toLowerCase()) && !small.has(b.toLowerCase());
    const visible = (page: Page) => pageSegments(page).filter((s) => s.kind !== "heading");
    const atStart = (text: string, from: number) => /(^|[.!?:]\s+)$/.test(text.slice(0, from));

    for (const page of pages) {
      for (const s of visible(page)) {
        for (const m of s.text.matchAll(PAIR)) {
          if (s.isProtected(m.index!, m.index! + m[0].length) || atStart(s.text, m.index!) || !isTerm(m[1], m[3])) continue;
          const key = termKey(m[0]);
          if (!configured.has(key)) add(key, m[0], page, s.pos(m.index!));
        }
      }
    }
    for (const page of pages) {
      for (const s of visible(page)) {
        for (const m of s.text.matchAll(WORD)) {
          const key = termKey(m[0]);
          if (!forms.has(key) || s.isProtected(m.index!, m.index! + m[0].length) || atStart(s.text, m.index!)) continue;
          add(key, m[0], page, s.pos(m.index!));
        }
      }
    }

    for (const bucket of forms.values()) {
      const used = [...bucket.entries()].filter(([, u]) => u.pages.size >= 2).sort((a, b) => b[1].pages.size - a[1].pages.size);
      if (used.length < 2) continue;
      if (used.some(([a]) => used.some(([b]) => a !== b && isDistinct(a, b)))) continue;
      const describe = (f: string, u: Use) => `"${f}" (${plural(u.pages.size, "page")})`;
      for (const [form, use] of used.slice(1)) {
        const others = used.filter(([f]) => f !== form).map(([f, u]) => describe(f, u)).join(", ");
        report(use.file, use.at, `${describe(form, use)} is also written ${others}. Pick one spelling and add it to vocab/terms.yaml.`);
      }
    }
  },
};

export const repeatedText: SiteRule = {
  scope: "site",
  id: "NL-X006",
  check: "X6",
  area: "consistency",
  severity: "suggestion",
  profiles: both,
  section: "2.5",
  title: "One fact, one place",
  detects: "The same paragraph of 25 words or more, or the same numbered list of three items or more, on two or more pages.",
  notFlagged: "Text inside code blocks. Short notices and shared snippets under 25 words.",
  bad: "The same six-step setup list on three connector pages.",
  good: "Write the steps once and link to them.",
  run(pages, _ctx, report) {
    const seen = new Map<string, { page: Page; node: Node }[]>();
    const norm = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();
    for (const page of pages) {
      visit(page.tree, (node: Node) => {
        let key: string | null = null;
        if (node.type === "paragraph") {
          const t = norm(toString(node as Paragraph));
          if (t.split(" ").length >= 25) key = `p:${t}`;
        } else if (node.type === "list" && (node as List).ordered && (node as List).children.length >= 3) {
          key = `l:${norm(toString(node as List))}`;
        }
        if (!key) return;
        const list = seen.get(key) ?? [];
        if (!list.some((e) => e.page === page)) list.push({ page, node });
        seen.set(key, list);
      });
    }
    for (const [key, list] of seen) {
      if (list.length < 2) continue;
      for (const { page, node } of list) {
        const others = list.filter((e) => e.page !== page).map((e) => e.page.rel);
        report(page.rel, start(node), `This ${key.startsWith("l:") ? "list" : "paragraph"} also appears on ${others.join(", ")}. State it once and link to it.`);
      }
    }
  },
};

export const siteRules: SiteRule[] = [duplicates, brokenLinks, orphans, parallelGroups, siblingPages, termTotals, termVariants, repeatedText];
