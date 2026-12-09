import { readFileSync } from "node:fs";
import type { Root } from "mdast";
import { toString } from "mdast-util-to-string";
import remarkFrontmatter from "remark-frontmatter";
import remarkGfm from "remark-gfm";
import remarkMdx from "remark-mdx";
import remarkParse from "remark-parse";
import { unified } from "unified";
import YAML from "yaml";
import type { Page, ParseFailure } from "./types.js";

const markdown = unified().use(remarkParse).use(remarkFrontmatter, ["yaml"]).use(remarkGfm).freeze();
const mdx = unified().use(remarkParse).use(remarkFrontmatter, ["yaml"]).use(remarkGfm).use(remarkMdx).freeze();

export function parsePage(path: string, rel: string, source?: string): Page | ParseFailure {
  const text = (source ?? readFileSync(path, "utf8")).replace(/^﻿/, "");
  const isMdx = path.endsWith(".mdx");
  let tree: Root;
  try {
    tree = (isMdx ? mdx : markdown).parse(text) as Root;
  } catch (err) {
    const e = err as { line?: number; column?: number; reason?: string; message: string };
    return { path, rel, line: e.line ?? 1, column: e.column ?? 1, reason: e.reason ?? e.message };
  }

  let frontmatter: Record<string, unknown> = {};
  const first = tree.children[0];
  if (first?.type === "yaml") {
    try {
      const data = YAML.parse(first.value);
      if (data && typeof data === "object" && !Array.isArray(data)) frontmatter = data;
    } catch (err) {
      const e = err as { linePos?: { line: number; col: number }[]; message: string };
      const pos = e.linePos?.[0];
      return {
        path,
        rel,
        line: (first.position?.start.line ?? 1) + (pos?.line ?? 1),
        column: pos?.col ?? 1,
        reason: `Frontmatter is not valid YAML: ${e.message.split("\n")[0]}`,
      };
    }
  }

  const h1 = tree.children.find((n) => n.type === "heading" && n.depth === 1);
  const fmTitle = typeof frontmatter.title === "string" && frontmatter.title.trim() ? frontmatter.title.trim() : null;
  const type = typeof frontmatter.type === "string" ? frontmatter.type.trim().toLowerCase() : null;

  return {
    path,
    rel,
    source: text,
    lines: text.split(/\r?\n/),
    mdx: isMdx,
    tree,
    frontmatter,
    title: fmTitle ?? (h1 ? toString(h1).trim() : null),
    type,
  };
}

export function isFailure(result: Page | ParseFailure): result is ParseFailure {
  return "reason" in result;
}
