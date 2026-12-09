import type { Code, Heading, Html, Nodes, Paragraph, Parent } from "mdast";
import { toString } from "mdast-util-to-string";
import type { Node } from "unist";
import { visit } from "unist-util-visit";
import type { PageRule } from "../types.js";
import { hasSpread, isJsx, jsxAttr, offsetIn, start, type JsxElement } from "./util.js";

const both = ["G", "M"] as const;

function isFenced(code: Code, lines: string[]): boolean {
  const pos = code.position?.start;
  if (!pos) return false;
  const text = lines[pos.line - 1]?.slice(pos.column - 1) ?? "";
  return /^(`{3,}|~{3,})/.test(text);
}

/** The sibling before `index`, skipping comments and inline switches. */
function previousBlock(parent: Parent, index: number): Nodes | undefined {
  for (let i = index - 1; i >= 0; i--) {
    const node = parent.children[i] as Nodes;
    if (node.type === "html" && /^\s*<!--[^]*-->\s*$/.test(node.value)) continue;
    if (node.type === "mdxFlowExpression" && /^\s*\/\*[^]*\*\/\s*$/.test(node.value)) continue;
    return node;
  }
  return undefined;
}

const OUTPUT_LANGS = new Set(["text", "plaintext", "txt", "output", "log", "console-output"]);
/** Wrappers that only carry MDX, not code a reader runs. */
const WRAPPER_LANGS = new Set(["mdx-code-block"]);

export const headingMarkup: PageRule = {
  scope: "page",
  id: "NL-T003",
  check: "T3",
  area: "markdown",
  severity: "warning",
  profiles: [...both],
  section: "5.1",
  title: "Headings carry no bold, code or links",
  detects: "A heading that contains bold text, inline code, a link or an image.",
  notFlagged: "A heading that is only a setting, field or type name in code font, as on reference pages.",
  bad: "## **Feature overview**\n## The [API](/api) key",
  good: "## Create a sprint",
  run(page, _ctx, report) {
    visit(page.tree, "heading", (heading: Heading) => {
      const named = heading.children.filter(
        (c) => c.type !== "mdxTextExpression" && !(c.type === "text" && /^[\s,/&{}#\w-]*$/.test(c.value) && !/[\p{L}]{2,}/u.test(c.value.replace(/\{#[\w-]+\}/g, ""))),
      );
      if (named.length > 0 && named.every((c) => c.type === "inlineCode")) return;
      const kinds: [string, string][] = [
        ["strong", "bold text"],
        ["inlineCode", "inline code"],
        ["link", "a link"],
        ["image", "an image"],
      ];
      for (const [type, what] of kinds) {
        let found: Node | undefined;
        visit(heading, type, (node) => {
          found ??= node;
        });
        if (found) report(start(found), `Heading contains ${what}. Use plain text in headings.`);
      }
    });
  },
};

export const codeLanguage: PageRule = {
  scope: "page",
  id: "NL-C001",
  check: "C1",
  area: "markdown",
  severity: "error",
  profiles: [...both],
  section: "5.8",
  title: "Code blocks declare a language",
  detects: "A fenced code block with no language after the opening fence.",
  notFlagged: "Indented code blocks. Fences tagged text or plaintext, which count as a language.",
  bad: "```\ncurl -fsSL https://get.example.com/install.sh | sh\n```",
  good: "```sh\ncurl -fsSL https://get.example.com/install.sh | sh\n```",
  run(page, _ctx, report) {
    visit(page.tree, "code", (code: Code) => {
      if (!code.lang && isFenced(code, page.lines)) {
        report(start(code), "Code block has no language. Add one after the opening fence, such as ```sh or ```json.");
      }
    });
  },
};

export const shellPrompt: PageRule = {
  scope: "page",
  id: "NL-C001-2",
  check: "C1",
  area: "markdown",
  severity: "warning",
  profiles: [...both],
  section: "5.8",
  title: "No prompts in copyable commands",
  detects: "A line in a shell code block that starts with a prompt such as $, %, PS> or C:\\>.",
  notFlagged: "Comments in sh and bash blocks. Lines inside a here-document. Blocks tagged text or output.",
  bad: "```sh\n$ npm install acme\n```",
  good: "```sh\nnpm install acme\n```",
  run(page, ctx, report) {
    const shells = new Set(ctx.config.lists.words("lists/shell-languages.txt").map((l) => l.toLowerCase()));
    const prompts = ctx.config.lists.patterns("lists/prompt-patterns.txt");
    visit(page.tree, "code", (code: Code) => {
      const lang = code.lang?.toLowerCase();
      if (!lang || !shells.has(lang) || !code.position) return;
      const patterns = lang === "console" ? [...prompts, /^# (?=[a-z])/] : prompts;
      let heredoc: string | null = null;
      code.value.split("\n").forEach((line, i) => {
        if (heredoc !== null) {
          if (line.trim() === heredoc) heredoc = null;
          return;
        }
        const match = patterns.map((p) => line.match(p)).find(Boolean);
        const opens = line.match(/<<-?\s*['"]?(\w+)['"]?/);
        if (opens) heredoc = opens[1];
        if (!match) return;
        const lineNo = code.position!.start.line + 1 + i;
        const sourceLine = page.lines[lineNo - 1] ?? "";
        const column = Math.max(sourceLine.indexOf(line), 0) + 1;
        report({ line: lineNo, column }, `Remove the prompt "${match[0].trim()}" so the command copies cleanly.`);
      });
    });
  },
};

const LEAD_IN_BREAKERS = new Set(["heading", "code", "thematicBreak", "yaml"]);

export const codeLeadIn: PageRule = {
  scope: "page",
  id: "NL-C002",
  check: "C2",
  area: "markdown",
  severity: "warning",
  profiles: [...both],
  section: "5.8",
  title: "Code blocks have a lead-in sentence",
  detects: "A fenced code block that directly follows a heading, another code block, a rule, or starts the page.",
  notFlagged:
    "A block after any paragraph or list. Output blocks (text, output, log) right after the command they show. Blocks inside MDX components such as tabs or code groups.",
  bad: "## Install\n\n```sh\nnpm install acme\n```",
  good: "## Install\n\nInstall the Acme SDK:\n\n```sh\nnpm install acme\n```",
  run(page, _ctx, report) {
    visit(page.tree, "code", (code: Code, index, parent) => {
      if (!parent || index === undefined || isJsx(parent as Node) || !isFenced(code, page.lines)) return;
      if (WRAPPER_LANGS.has(code.lang?.toLowerCase() ?? "")) return;
      const prev = previousBlock(parent as Parent, index);
      if (prev?.type === "code" && OUTPUT_LANGS.has(code.lang?.toLowerCase() ?? "")) return;
      if (prev === undefined ? parent.type === "root" : LEAD_IN_BREAKERS.has(prev.type)) {
        report(start(code), "Add a sentence before this code block that says what it does.");
      }
    });
  },
};

const RUN_THE_FOLLOWING = /^run (the following|this|these)( commands?)?\b/i;

export const runTheFollowing: PageRule = {
  scope: "page",
  id: "NL-C002-2",
  check: "C2",
  area: "markdown",
  severity: "warning",
  profiles: ["G"],
  section: "5.5",
  title: "Lead-ins say what the code does",
  detects: 'Profile G: a code block introduced with "Run the following command" or "Run this command".',
  notFlagged: "Profile M, where this wording is allowed.",
  bad: "Run the following command:",
  good: "List the buckets in the project:",
  run(page, _ctx, report) {
    visit(page.tree, "code", (_code: Code, index, parent) => {
      if (!parent || index === undefined) return;
      const prev = previousBlock(parent as Parent, index);
      if (prev?.type === "paragraph" && RUN_THE_FOLLOWING.test(toString(prev as Paragraph).trim())) {
        report(start(prev), 'Say what the command does instead of "Run the following command".');
      }
    });
  },
};

export const headingLevels: PageRule = {
  scope: "page",
  id: "NL-D003",
  also: [{ id: "NL-AC010", check: "AC10" }],
  check: "D3",
  area: "markdown",
  severity: "error",
  profiles: [...both],
  section: "23.7",
  title: "One h1 and no skipped heading levels",
  detects:
    "More than one h1 on a page, or a heading that skips a level, such as an h2 followed by an h4. On Mintlify (platform: mintlify) the frontmatter title counts as an h1.",
  notFlagged: "Headings inside code blocks. The first heading on a page with no title, whatever its level.",
  bad: "# Webhooks\n## Add a webhook\n#### Signing secret",
  good: "# Webhooks\n## Add a webhook\n### Signing secret",
  run(page, ctx, report) {
    const headings: Heading[] = [];
    visit(page.tree, "heading", (h: Heading) => {
      headings.push(h);
    });
    const fmTitle = typeof page.frontmatter.title === "string" && page.frontmatter.title.trim() !== "";
    const titleIsH1 = fmTitle && ctx.config.platform === "mintlify";
    const h1s = headings.filter((h) => h.depth === 1);
    const extra = titleIsH1 ? h1s : h1s.slice(1);
    for (const h of extra) {
      report(
        start(h),
        titleIsH1
          ? "Second h1: Mintlify already shows the frontmatter title as the h1. Remove this heading or make it an h2."
          : "Page has more than one h1. Keep one and make the others h2.",
      );
    }
    let prev: number | null = fmTitle ? 1 : null;
    for (const h of headings) {
      if (prev !== null && h.depth > prev + 1) {
        report(start(h), `Heading level skips from h${prev} to h${h.depth}. Use an h${prev + 1}.`);
      }
      prev = h.depth;
    }
  },
};

export const pageTitle: PageRule = {
  scope: "page",
  id: "NL-AC009",
  check: "AC9",
  area: "markdown",
  severity: "error",
  profiles: [...both],
  section: "29",
  title: "Every page has a title",
  detects: "A page with no frontmatter title and no h1.",
  notFlagged: "Pages listed in .norma/ignore.txt, such as partials that are included in other pages.",
  bad: "## Rotate a key\n\nKeys expire after 90 days.",
  good: "---\ntitle: Rotate an API key\n---",
  run(page, _ctx, report) {
    if (!page.title) report({ line: 1, column: 1 }, "Page has no title. Add a title in the frontmatter or an h1.");
  },
};

const HTML_IMG = /<img\b[^>]*>/gi;

export const imageAlt: PageRule = {
  scope: "page",
  id: "NL-AC011",
  check: "AC11",
  area: "markdown",
  severity: "error",
  profiles: [...both],
  section: "29",
  title: "HTML and JSX images have an alt attribute",
  detects: "An HTML or JSX <img> with no alt attribute.",
  notFlagged: 'alt="", which marks an image as decorative. JSX images that spread props, which may carry alt.',
  bad: '<img src="/img/limits.png" />',
  good: '<img src="/img/limits.png" alt="The Limits page lists five API keys per workspace." />',
  run(page, _ctx, report) {
    const message = 'Image has no alt attribute. Add alt text, or alt="" if it is decorative.';
    visit(page.tree, (node: Node) => {
      if (node.type === "html") {
        const value = (node as Html).value;
        for (const m of value.matchAll(HTML_IMG)) {
          if (!/\balt\s*=/i.test(m[0])) report(offsetIn(node, value, m.index!), message);
        }
      } else if (isJsx(node) && node.name === "img" && !jsxAttr(node, "alt") && !hasSpread(node)) {
        report(start(node), message);
      }
    });
  },
};

function jsxDescendants(node: JsxElement, name: string): JsxElement[] {
  const out: JsxElement[] = [];
  visit(node, (child: Node) => {
    if (child !== node && isJsx(child) && child.name === name) out.push(child);
  });
  return out;
}

export const tableHeaders: PageRule = {
  scope: "page",
  id: "NL-AC013",
  check: "AC13",
  area: "markdown",
  severity: "warning",
  profiles: [...both],
  section: "29",
  title: "HTML tables have header cells",
  detects: "An HTML or JSX <table> with no <th> cells.",
  notFlagged: "Markdown tables, which always have a header row. HTML tables split across blocks, where the whole table cannot be read.",
  bad: "<table><tr><td>Plan</td></tr></table>",
  good: "<table><tr><th>Plan</th></tr></table>",
  run(page, _ctx, report) {
    const message = "Table has no header cells. Make the first row <th> cells.";
    visit(page.tree, (node: Node) => {
      if (node.type === "html") {
        const value = (node as Html).value;
        for (const m of value.matchAll(/<table\b[^]*?<\/table>/gi)) {
          if (!/<th\b/i.test(m[0])) report(offsetIn(node, value, m.index!), message);
        }
      } else if (isJsx(node) && node.name === "table" && jsxDescendants(node, "th").length === 0) {
        report(start(node), message);
      }
    });
  },
};

export const videoCaptions: PageRule = {
  scope: "page",
  id: "NL-AC015",
  check: "AC15",
  area: "markdown",
  severity: "warning",
  profiles: [...both],
  section: "29",
  title: "Videos have captions",
  detects: 'An HTML or JSX <video> with no <track kind="captions">.',
  notFlagged: "Embedded players such as YouTube or Vimeo, whose captions can only be checked in a browser.",
  bad: '<video src="demo.mp4" />',
  good: '<video src="demo.mp4"><track kind="captions" src="demo.vtt" /></video>',
  run(page, _ctx, report) {
    const message = 'Video has no captions. Add <track kind="captions" src="..."> inside the <video>.';
    const captions = /<track\b[^>]*\bkind\s*=\s*["']?captions/i;
    visit(page.tree, (node: Node, _index, parent) => {
      if (node.type === "paragraph" && node.position) {
        // Inline HTML arrives as separate open and close tags, so read the paragraph's source as one piece.
        const from = node.position.start.offset ?? 0;
        const raw = page.source.slice(from, node.position.end.offset ?? from);
        for (const m of raw.matchAll(/<video\b[^>]*\/>|<video\b[^]*?<\/video>/gi)) {
          if (!captions.test(m[0])) report(offsetIn(node, raw, m.index!), message);
        }
      } else if (node.type === "html" && (parent as Node | undefined)?.type !== "paragraph") {
        const value = (node as Html).value;
        for (const m of value.matchAll(/<video\b[^>]*\/>|<video\b[^]*?<\/video>/gi)) {
          if (!captions.test(m[0])) report(offsetIn(node, value, m.index!), message);
        }
      } else if (isJsx(node) && node.name === "video" && !hasSpread(node)) {
        const tracks = jsxDescendants(node, "track");
        const ok = tracks.some((t) => jsxAttr(t, "kind")?.value === "captions");
        if (!ok) report(start(node), message);
      }
    });
  },
};

export const conflictMarkers: PageRule = {
  scope: "page",
  id: "NL-I006-2",
  check: "I6",
  area: "markdown",
  severity: "error",
  profiles: [...both],
  section: "21.1",
  title: "No leftover merge-conflict markers",
  detects: "Git merge-conflict markers left in a page: a line starting with <<<<<<<, with ======= and >>>>>>> lines after it.",
  notFlagged: "Markers inside a fenced code block, where a page shows what a conflict looks like. A ======= line on its own, which can underline a heading.",
  bad: "<<<<<<< HEAD\nKeys expire after 90 days.\n=======\nKeys expire after 30 days.\n>>>>>>> main",
  good: "Keys expire after 90 days.",
  run(page, _ctx, report) {
    let fence: string | null = null;
    page.lines.forEach((line, i) => {
      const f = line.match(/^\s*(`{3,}|~{3,})/);
      if (f) {
        if (fence === null) fence = f[1];
        else if (f[1][0] === fence[0] && f[1].length >= fence.length) fence = null;
        return;
      }
      if (fence === null && /^<{7}(\s|$)/.test(line)) {
        report({ line: i + 1, column: 1 }, "Merge-conflict marker left in the page. Resolve the conflict and remove the <<<<<<<, ======= and >>>>>>> lines.");
      }
    });
  },
};

export const markdownRules: PageRule[] = [
  headingMarkup,
  codeLanguage,
  shellPrompt,
  codeLeadIn,
  runTheFollowing,
  headingLevels,
  pageTitle,
  imageAlt,
  tableHeaders,
  videoCaptions,
  conflictMarkers,
];
