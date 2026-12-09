import type { Heading, List, Nodes, Root, RootContent } from "mdast";
import { toString } from "mdast-util-to-string";
import type { Node } from "unist";
import { visit } from "unist-util-visit";
import type { Page, PageRule, Profile, Rule, RuleContext, SiteRule } from "../types.js";
import { isJsx, start, type JsxElement } from "./util.js";

const both: Profile[] = ["G", "M"];
const TASK_TYPES = new Set(["how-to", "get-started", "tutorial"]);
const TOKEN_BUDGETS: Record<string, number> = { "get-started": 15000, concept: 20000, reference: 25000 };

const text = (n: Node) => toString(n as Nodes).trim();
const lower = (s: string) => s.trim().toLowerCase();

function headings(page: Page, depth?: number): Heading[] {
  const out: Heading[] = [];
  visit(page.tree, "heading", (h: Heading) => {
    if (depth === undefined || h.depth === depth) out.push(h);
  });
  return out;
}

/** Top-level blocks, with JSX wrappers that only hold content looked through. */
function blocks(root: Root): RootContent[] {
  return root.children.filter((n) => n.type !== "yaml" && n.type !== "mdxjsEsm");
}

interface Template {
  variants?: Record<string, { sections?: (string | { heading: string; last?: boolean; required?: boolean })[] }>;
  last_any_of?: string[];
}

/** The heading a page's template puts last, from .norma/templates/, for the variant set in norma.yaml. */
function lastHeadings(ctx: RuleContext, type: string): string[] {
  let template: Template;
  try {
    template = ctx.config.lists.yaml<Template>(`templates/${type}.yaml`);
  } catch {
    return [];
  }
  if (template?.last_any_of) return template.last_any_of;
  const chosen = ((ctx.config.raw.templates ?? {}) as Record<string, string>)[type];
  const variants = template?.variants ?? {};
  const variant = (chosen && variants[chosen]) || Object.values(variants)[0];
  const last = variant?.sections?.find((s) => typeof s === "object" && s.last);
  return last && typeof last === "object" && !last.heading.includes("<") ? [last.heading] : [];
}

function requiresHeading(ctx: RuleContext, type: string, heading: string): boolean {
  try {
    const template = ctx.config.lists.yaml<Template>(`templates/${type}.yaml`);
    const chosen = ((ctx.config.raw.templates ?? {}) as Record<string, string>)[type];
    const variants = template?.variants ?? {};
    const variant = (chosen && variants[chosen]) || Object.values(variants)[0];
    return !!variant?.sections?.some((s) => typeof s === "object" && s.required && lower(s.heading) === lower(heading));
  } catch {
    return false;
  }
}

export const pageType: SiteRule = {
  scope: "site",
  id: "NL-PT002",
  check: "PT2",
  area: "structure",
  severity: "warning",
  profiles: both,
  section: "1",
  title: "Page declares its type",
  detects:
    "A page with no type in its frontmatter. Types: how-to, get-started, tutorial, concept, reference, troubleshooting, overview, landing, faq, best-practices, changelog. Rules that depend on the type skip pages without one. When no page on the site declares a type, this is reported once for the site.",
  notFlagged: "Pages listed in .norma/ignore.txt. The rule can be turned off for sites that do not use types.",
  bad: "---\ntitle: Rotate an API key\n---",
  good: "---\ntitle: Rotate an API key\ntype: how-to\n---",
  run(pages, _ctx, report) {
    if (pages.length === 0) return;
    if (pages.every((p) => !p.type)) {
      report(null, undefined, "No page declares a type. Add type: how-to, concept, reference or another Norma page type to each page's frontmatter to turn on the template checks, or set NL-PT002: off.");
      return;
    }
    for (const page of pages) {
      if (!page.type) report(page.rel, { line: 1, column: 1 }, "Page has no type. Add type: how-to, concept, reference or another Norma page type to the frontmatter.");
    }
  },
};

const GENERIC_TITLES = new Set(["overview", "introduction", "how it works"]);

export const titleForm: PageRule = {
  scope: "page",
  id: "NL-T001",
  check: "T1",
  area: "structure",
  severity: "warning",
  profiles: both,
  section: "5.1",
  title: "Titles say what the page covers",
  detects: 'A page title that starts with "How to", or a concept, reference or overview page titled only "Overview", "Introduction" or "How it works".',
  notFlagged: '"How it works" as a section heading. Titles in code font.',
  bad: "How to rotate an API key\nOverview   (on a concept page)",
  good: "Rotate an API key\nAPI keys",
  run(page, _ctx, report) {
    if (!page.title) return;
    const at = titleLine(page);
    if (/^how to\b/i.test(page.title)) report(at, `Start the title with the task, not "How to": "${page.title.replace(/^how to\s+/i, "").replace(/^./, (c) => c.toUpperCase())}".`);
    else if (["concept", "reference", "overview"].includes(page.type ?? "") && GENERIC_TITLES.has(lower(page.title))) {
      report(at, `"${page.title}" says nothing on its own. Name what the page covers.`);
    }
  },
};

function titleLine(page: Page) {
  const line = page.lines.findIndex((l) => /^title\s*:/.test(l));
  if (line >= 0 && line < 40) return { line: line + 1, column: 1 };
  const h1 = headings(page, 1)[0];
  return start(h1) ?? { line: 1, column: 1 };
}

export const ingTitle: PageRule = {
  scope: "page",
  id: "NL-T001-2",
  check: "T1",
  area: "structure",
  severity: "suggestion",
  profiles: both,
  section: "5.1",
  title: "Task titles start with a verb, not an -ing word",
  detects: 'A title whose first word ends in -ing and is not a noun from lists/ing-nouns.txt ("Billing", "Pricing").',
  notFlagged: "Nouns in lists/ing-nouns.txt and names in vocab/accept.txt.",
  bad: "Rotating API keys",
  good: "Rotate API keys",
  run(page, ctx, report) {
    const first = page.title?.split(/\s+/)[0] ?? "";
    if (!/^\p{L}{4,}ing$/u.test(first)) return;
    const nouns = new Set(ctx.config.lists.words("lists/ing-nouns.txt").map(lower));
    const names = new Set(ctx.config.lists.words("vocab/accept.txt"));
    if (nouns.has(lower(first)) || names.has(first)) return;
    report(titleLine(page), `Start the title with a verb: "${first}" reads as a gerund. For example, "${first.replace(/ing$/, "")}..." or a noun phrase.`);
  },
};

export const troubleshootTitle: PageRule = {
  scope: "page",
  id: "NL-T001-3",
  check: "T1",
  area: "structure",
  severity: "warning",
  profiles: both,
  section: "9.4",
  title: 'Troubleshooting titles start with "Troubleshoot"',
  detects: 'A page with type: troubleshooting whose title does not start with "Troubleshoot".',
  notFlagged: 'One page per error (variant T4), titled "<code>: <name>".',
  bad: "Webhook problems",
  good: "Troubleshoot webhooks",
  run(page, _ctx, report) {
    if (page.type !== "troubleshooting" || !page.title) return;
    if (/^troubleshoot/i.test(page.title) || /^[\w.-]+\d[\w.-]*:\s/.test(page.title)) return;
    report(titleLine(page), 'Start a troubleshooting title with "Troubleshoot", such as "Troubleshoot webhooks".');
  },
};

function descriptionOf(page: Page): { value: string | null; at: { line: number; column: number } } {
  const raw = page.frontmatter.description;
  const line = page.lines.findIndex((l) => /^description\s*:/.test(l));
  const at = line >= 0 ? { line: line + 1, column: 1 } : { line: 1, column: 1 };
  return { value: typeof raw === "string" ? raw.trim() : null, at };
}

export const description: PageRule = {
  scope: "page",
  id: "NL-T002",
  check: "T2",
  area: "structure",
  severity: "error",
  profiles: both,
  section: "14.3",
  title: "Every page has a description",
  detects: "A page with no description in its frontmatter, or an empty one. Search results, link previews and AI tools show it.",
  notFlagged: "Pages listed in .norma/ignore.txt.",
  bad: "---\ntitle: Webhooks\n---",
  good: "---\ntitle: Webhooks\ndescription: Receive an HTTP request from Acme each time an event happens in your workspace.\n---",
  run(page, _ctx, report) {
    const d = descriptionOf(page);
    if (!d.value) report(d.at, "Page has no description. Add one sentence to the frontmatter that says what the page helps the reader do.");
  },
};

function plain(markdown: string): string {
  return markdown.replace(/`([^`]*)`/g, "$1").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[*_]/g, "");
}

export const descriptionLength: PageRule = {
  scope: "page",
  id: "NL-T002-2",
  check: "T2",
  area: "structure",
  severity: "warning",
  profiles: both,
  section: "14.3",
  title: "Description length",
  detects: "A description outside description_length in norma.yaml (120 to 160 characters by default), counted without Markdown.",
  notFlagged: "Pages with no description, which NL-T002 reports.",
  bad: "description: Webhooks.",
  good: "description: Receive an HTTP request from Acme each time an event happens in your workspace.",
  run(page, ctx, report) {
    const d = descriptionOf(page);
    if (!d.value) return;
    const range = ctx.config.raw.description_length;
    const [min, max] = Array.isArray(range) && range.length === 2 ? range.map(Number) : [120, 160];
    const n = plain(d.value).length;
    if (n < min) report(d.at, `Description has ${n} characters. Aim for ${min} to ${max}, so search results show a full sentence.`);
    else if (n > max) report(d.at, `Description has ${n} characters. Keep it to ${max} or fewer, or search results cut it off.`);
  },
};

export const descriptionOpener: PageRule = {
  scope: "page",
  id: "NL-T002-3",
  check: "T2",
  area: "structure",
  severity: "warning",
  profiles: both,
  section: "14.3",
  title: "Descriptions start with what the page gives",
  detects: 'A description that opens with a phrase from lists/description-openers.txt, such as "Learn how to" or "This page".',
  notFlagged: "The same words later in the description.",
  bad: "description: Learn how to receive events from Acme.",
  good: "description: Receive an HTTP request from Acme each time an event happens in your workspace.",
  run(page, ctx, report) {
    const d = descriptionOf(page);
    if (!d.value) return;
    const openers = ctx.config.lists.words("lists/description-openers.txt").sort((a, b) => b.length - a.length);
    const hit = openers.find((o) => new RegExp(`^${o.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(d.value!));
    if (hit) report(d.at, `Description opens with "${hit}". Start with what the reader can do or find, such as "Receive events from..."`);
  },
};

export const descriptionProduct: PageRule = {
  scope: "page",
  id: "NL-T002-4",
  check: "T2",
  area: "structure",
  severity: "suggestion",
  profiles: both,
  section: "23.3",
  title: "Descriptions name the product",
  detects: "A description that does not contain product_name from norma.yaml.",
  notFlagged: "Sites with no product_name set.",
  bad: "description: Receive an HTTP request each time an event happens.   (product_name: Acme)",
  good: "description: Receive an HTTP request from Acme each time an event happens.",
  run(page, ctx, report) {
    const name = ctx.config.productName.trim();
    const d = descriptionOf(page);
    if (!name || !d.value) return;
    if (!d.value.toLowerCase().includes(name.toLowerCase())) report(d.at, `Description does not name ${name}. Search and AI answers quote it without the page around it.`);
  },
};

export const numberedHeading: PageRule = {
  scope: "page",
  id: "NL-T003-2",
  check: "T3",
  area: "structure",
  severity: "warning",
  profiles: both,
  section: "5.1",
  title: "No numbers in headings",
  detects: 'A heading that starts with a sequence number from lists/heading-number-patterns.txt: "1.", "1)", "Step 1", "Part 2", "Stage 3" without a colon.',
  notFlagged: '"Stage 1: <outcome>" headings on multi-stage pages. Version numbers. Sites that set heading_numbers: on.',
  bad: "## 1. Install the CLI\n## Step 2 Configure it",
  good: "## Install the CLI\n## Configure the CLI",
  run(page, ctx, report) {
    const setting = ctx.config.raw.heading_numbers;
    if (setting === true || setting === "on") return;
    const patterns = ctx.config.lists.patterns("lists/heading-number-patterns.txt");
    for (const h of headings(page)) {
      if (h.depth === 1) continue;
      const t = text(h);
      if (patterns.some((p) => p.test(t))) report(start(h), `Remove the number from "${t}". Headings are found by search and links, where numbers mislead.`);
    }
  },
};

export const genericHeading: PageRule = {
  scope: "page",
  id: "NL-T003-4",
  check: "T3",
  area: "structure",
  severity: "warning",
  profiles: both,
  section: "5.1",
  title: "Headings say what the section covers",
  detects:
    'A heading from lists/generic-headings.txt: Introduction, Details, More, Notes, Misc. "Overview" is reported only when the page title already says overview.',
  notFlagged: '"Overview" as the title of an overview page. "How <name> works".',
  bad: "# Webhooks overview\n## Overview\n## Details",
  good: "# Webhooks\n## How webhooks are signed",
  run(page, ctx, report) {
    const generic = ctx.config.lists.words("lists/generic-headings.txt").map(lower);
    const titleSaysOverview = /\boverview\b/i.test(page.title ?? "");
    for (const h of headings(page)) {
      if (h.depth === 1) continue;
      const t = lower(text(h));
      if (!generic.includes(t)) continue;
      if (t === "overview" && !titleSaysOverview) continue;
      report(start(h), `"${text(h)}" says nothing on its own. Name what the section covers.`);
    }
  },
};

export const headingRepeatsTitle: PageRule = {
  scope: "page",
  id: "NL-T003-5",
  check: "T3",
  area: "structure",
  severity: "warning",
  profiles: both,
  section: "5.1",
  title: "Headings do not repeat the title",
  detects: "An h2 or lower heading with the same text as the page title.",
  notFlagged: "Headings that only share some words with the title. A body h1 that repeats the frontmatter title.",
  bad: "title: Webhooks\n## Webhooks",
  good: "title: Webhooks\n## Add a webhook",
  run(page, _ctx, report) {
    if (!page.title) return;
    for (const h of headings(page)) {
      if (h.depth > 1 && lower(text(h)) === lower(page.title)) report(start(h), "Heading repeats the page title. Name what this section covers.");
    }
  },
};

export const headingPunctuation: PageRule = {
  scope: "page",
  id: "NL-T003-6",
  check: "T3",
  area: "structure",
  severity: "warning",
  profiles: ["M"],
  section: "5.1",
  title: "Headings end without punctuation",
  detects: "Profile M: a heading that ends with a full stop, colon or question mark.",
  notFlagged: "Question headings on FAQ pages. Profile G.",
  bad: "## Before you begin:",
  good: "## Before you begin",
  run(page, _ctx, report) {
    for (const h of headings(page)) {
      const t = text(h);
      if (!/[.:?]$/.test(t)) continue;
      if (t.endsWith("?") && page.type === "faq") continue;
      report(start(h), `Remove the "${t.at(-1)}" at the end of the heading.`);
    }
  },
};

function isPrerequisite(ctx: RuleContext, h: Heading): boolean {
  const names = ctx.config.lists.words("lists/prerequisite-headings.txt").map(lower);
  return names.includes(lower(text(h)).replace(/[.:]+$/, ""));
}

const CLOSING = new Set(["next steps", "related", "see also", "learn more", "in this section"]);

export const partOrder: PageRule = {
  scope: "page",
  id: "NL-T004",
  check: "T4",
  area: "structure",
  severity: "warning",
  profiles: both,
  section: "14.1",
  title: "Parts of the page in order",
  detects:
    'Parts out of the standard order: "Before you begin" after another h2, "Next steps", "Related" or "See also" before another h2, or no intro paragraph between the title and the first h2.',
  notFlagged: "Pages with one h2. Overview, landing and changelog pages. A Verify section before Next steps.",
  bad: "# Rotate a key\n## Rotate the key\n## Before you begin",
  good: "# Rotate a key\nKeys expire after 90 days.\n## Before you begin\n## Rotate the key\n## Next steps",
  run(page, ctx, report) {
    if (["overview", "landing", "changelog"].includes(page.type ?? "")) return;
    const h2s = headings(page, 2);
    if (h2s.length < 2) return;
    h2s.forEach((h, i) => {
      if (i > 0 && isPrerequisite(ctx, h)) report(start(h), `Move "${text(h)}" to be the first section, before any steps.`);
      if (i < h2s.length - 1 && CLOSING.has(lower(text(h)))) report(start(h), `Move "${text(h)}" to the end of the page.`);
    });
    const body = blocks(page.tree);
    const firstH2 = body.findIndex((n) => n.type === "heading" && n.depth === 2);
    const intro = body.slice(0, firstH2).some((n) => n.type === "paragraph" || (isJsx(n as Node) && toString(n as Nodes).trim().length > 0));
    if (firstH2 >= 0 && !intro) report(start(body[firstH2]), "Add an intro paragraph before the first section: one or two sentences on what the page covers.");
  },
};

/** Numbered lists that are procedures, not sub-steps nested in another list. */
function orderedLists(page: Page): List[] {
  const out: List[] = [];
  visit(page.tree, "list", (l: List, _i, parent) => {
    if (l.ordered && parent?.type !== "listItem") out.push(l);
  });
  return out;
}

export const prerequisitesFirst: PageRule = {
  scope: "page",
  id: "NL-P001",
  check: "P1",
  area: "structure",
  severity: "warning",
  profiles: both,
  section: "5.4",
  title: "Prerequisites before the steps",
  detects: 'On a how-to, get-started or tutorial page, a numbered list before the "Before you begin" section.',
  notFlagged: "Pages with no prerequisites section. Numbered lists inside the prerequisites section.",
  bad: "## Rotate the key\n1. Open Settings.\n## Before you begin",
  good: "## Before you begin\n## Rotate the key\n1. Open Settings.",
  run(page, ctx, report) {
    if (!TASK_TYPES.has(page.type ?? "")) return;
    const prereq = headings(page, 2).find((h) => isPrerequisite(ctx, h));
    if (!prereq?.position) return;
    const first = orderedLists(page)[0];
    if (first?.position && first.position.start.line < prereq.position.start.line) {
      report(start(first), `Steps start before "${text(prereq)}". Move the prerequisites above the first step.`);
    }
  },
};

export const stepCount: PageRule = {
  scope: "page",
  id: "NL-P005",
  check: "P5",
  area: "structure",
  severity: "warning",
  profiles: both,
  section: "5.5",
  title: "Procedures are short",
  detects: "On a how-to, get-started or tutorial page, a numbered list with more top-level steps than max_steps_per_procedure (10 by default).",
  notFlagged: "Sub-steps in nested lists. Numbered lists on other page types.",
  bad: "1. ... 14. (14 steps in one list)",
  good: "Split into two sections of seven steps each.",
  run(page, ctx, report) {
    if (!TASK_TYPES.has(page.type ?? "")) return;
    const max = Number(ctx.config.raw.max_steps_per_procedure ?? 10);
    for (const list of orderedLists(page)) {
      if (list.children.length > max) report(start(list), `This procedure has ${list.children.length} steps. Split it into sections of ${max} or fewer.`);
    }
  },
};

export const closingSection: PageRule = {
  scope: "page",
  id: "NL-P006",
  check: "P6",
  area: "structure",
  severity: "warning",
  profiles: both,
  section: "14.1",
  title: "Pages end with the section their template names",
  detects:
    'A how-to, get-started or tutorial page whose last h2 is not the closing section in its template (usually "Next steps"), a how-to with no "Verify" section, or a reference or concept page whose last h2 is not "Related" or "See also". Read from .norma/templates/.',
  notFlagged: "Pages with no h2. Troubleshooting, overview, landing, FAQ and changelog pages.",
  bad: "type: how-to\n## Rotate the key\n## Troubleshooting",
  good: "type: how-to\n## Rotate the key\n## Verify\n## Next steps",
  run(page, ctx, report) {
    const type = page.type ?? "";
    if (!TASK_TYPES.has(type) && type !== "reference" && type !== "concept") return;
    const h2s = headings(page, 2);
    if (h2s.length === 0) return;
    const expected = lastHeadings(ctx, type);
    const last = h2s.at(-1)!;
    if (expected.length && !expected.map(lower).includes(lower(text(last)))) {
      report(start(last), `End the page with ${expected.map((e) => `"${e}"`).join(" or ")}, the last section of the ${type} template.`);
    }
    if (type === "how-to" && requiresHeading(ctx, type, "Verify") && !h2s.some((h) => lower(text(h)) === "verify")) {
      report(start(last), 'Add a "Verify" section that tells the reader how to check the task worked.');
    }
  },
};

export const stepsOnReference: PageRule = {
  scope: "page",
  id: "NL-R002",
  check: "R2",
  area: "structure",
  severity: "warning",
  profiles: both,
  section: "1.11",
  title: "Reference and concept pages hold no steps",
  detects: "On a reference or concept page, a numbered list of three or more items that each start with a verb from lists/action-verbs.txt.",
  notFlagged: "Numbered lists of facts, such as ranked limits. Code blocks.",
  bad: "type: concept\n1. Open Settings.\n2. Click Keys.\n3. Create a key.",
  good: "Move the steps to a how-to page and link to it.",
  run(page, ctx, report) {
    if (page.type !== "reference" && page.type !== "concept") return;
    const verbs = new Set(ctx.config.lists.words("lists/action-verbs.txt").map(lower));
    for (const list of orderedLists(page)) {
      if (list.children.length < 3) continue;
      const allSteps = list.children.every((item) => verbs.has(lower(text(item).split(/\s+/)[0] ?? "")));
      if (allSteps) report(start(list), `These are steps on a ${page.type} page. Move them to a how-to page and link to it.`);
    }
  },
};

export const adviceOnReference: PageRule = {
  scope: "page",
  id: "NL-R002-2",
  check: "R2",
  area: "structure",
  severity: "suggestion",
  profiles: both,
  section: "1.11",
  title: "Reference pages describe, they do not advise",
  detects: 'On a reference page, a phrase from lists/advice-phrases.txt such as "we recommend" or "best practice".',
  notFlagged: "A Remarks section. Code.",
  bad: "We recommend a timeout of 30 seconds.",
  good: "Default: 30 seconds. For advice on timeouts, see Best practices for webhooks.",
  run(page, ctx, report) {
    if (page.type !== "reference") return;
    const phrases = ctx.config.lists.words("lists/advice-phrases.txt");
    let inRemarks = false;
    for (const node of blocks(page.tree)) {
      if (node.type === "heading") inRemarks = lower(text(node)) === "remarks";
      if (inRemarks || node.type !== "paragraph") continue;
      const t = text(node);
      const hit = phrases.find((p) => new RegExp(`\\b${p}\\b`, "i").test(t));
      if (hit) report(start(node), `"${hit}" is advice. Keep reference pages to facts, and link to a best-practices page.`);
    }
  },
};

export const hiddenAnswer: PageRule = {
  scope: "page",
  id: "NL-A001",
  check: "A1",
  area: "structure",
  severity: "suggestion",
  profiles: both,
  section: "23.2",
  title: "The main answer is not hidden",
  detects: "A page whose only numbered list, or only table, is inside a component from lists/hiding-components.txt (Tabs, Accordion, details). Search and AI tools may skip it.",
  notFlagged: "Pages with another numbered list or table in the body. Optional detail in an accordion.",
  bad: "<Accordion>\n1. Open Settings.\n2. Create a key.\n</Accordion>",
  good: "1. Open Settings.\n2. Create a key.",
  run(page, ctx, report) {
    const hiders = new Set(ctx.config.lists.words("lists/hiding-components.txt"));
    for (const kind of ["list", "table"] as const) {
      const found: { node: Node; hidden: boolean }[] = [];
      visit(page.tree, (node: Node, _i, parent) => {
        if (node.type !== kind || (kind === "list" && !(node as List).ordered)) return;
        if (parent && (parent as Node).type === "listItem") return;
        found.push({ node, hidden: false });
      });
      if (found.length === 0) continue;
      const ancestorsHidden = (target: Node) => {
        let hidden = false;
        const walk = (n: Node, inside: boolean): boolean => {
          if (n === target) {
            hidden = inside;
            return true;
          }
          const here = inside || (isJsx(n) && hiders.has((n as JsxElement).name ?? "")) || (n.type === "html" && /<details/i.test((n as unknown as { value: string }).value));
          return ((n as { children?: Node[] }).children ?? []).some((c) => walk(c, here));
        };
        walk(page.tree, false);
        return hidden;
      };
      const all = found.map((f) => ({ ...f, hidden: ancestorsHidden(f.node) }));
      if (all.every((f) => f.hidden)) {
        report(start(all[0].node), `The page's only ${kind === "list" ? "numbered list" : "table"} is inside a collapsed or tabbed component. Put the main answer in the page body.`);
      }
    }
  },
};

export const tokenBudget: PageRule = {
  scope: "page",
  id: "NL-D012",
  check: "D12",
  area: "structure",
  severity: "warning",
  profiles: both,
  section: "23.4",
  title: "Pages fit an AI tool's reading budget",
  detects: "A page longer than its type's budget, at four characters per token: get-started 15,000 tokens, concept 20,000, reference 25,000.",
  notFlagged: "Page types with no budget.",
  bad: "A 120,000-character concept page.",
  good: "Split it into a concept page and linked reference pages.",
  run(page, _ctx, report) {
    const budget = TOKEN_BUDGETS[page.type ?? ""];
    if (!budget) return;
    const tokens = Math.round(page.source.length / 4);
    if (tokens > budget) report({ line: 1, column: 1 }, `Page is about ${tokens.toLocaleString("en-US")} tokens. Keep ${page.type} pages under ${budget.toLocaleString("en-US")} so AI tools can read them whole.`);
  },
};

export const structureRules: Rule[] = [
  pageType,
  titleForm,
  ingTitle,
  troubleshootTitle,
  description,
  descriptionLength,
  descriptionOpener,
  descriptionProduct,
  numberedHeading,
  genericHeading,
  headingRepeatsTitle,
  headingPunctuation,
  partOrder,
  prerequisitesFirst,
  stepCount,
  closingSection,
  stepsOnReference,
  adviceOnReference,
  hiddenAnswer,
  tokenBudget,
];
