import type { Root } from "mdast";

export type Severity = "error" | "warning" | "suggestion";
export type Area = "prose" | "markdown" | "structure" | "consistency" | "llms";
export type Profile = "G" | "M";

export const SEVERITY_RANK: Record<Severity, number> = { error: 3, warning: 2, suggestion: 1 };

export interface Position {
  line: number;
  column: number;
}

export interface Finding {
  rule: string;
  /** Other rule IDs that report the same fault against another Norma check. */
  also: string[];
  check: string;
  area: Area;
  severity: Severity;
  /** Path relative to the project root, or null for a site-wide finding. */
  file: string | null;
  line: number;
  column: number;
  message: string;
  section: string;
}

export interface Page {
  /** Absolute path. */
  path: string;
  /** Path relative to the project root, with forward slashes. */
  rel: string;
  source: string;
  lines: string[];
  mdx: boolean;
  tree: Root;
  frontmatter: Record<string, unknown>;
  title: string | null;
  type: string | null;
}

export interface ParseFailure {
  path: string;
  rel: string;
  line: number;
  column: number;
  reason: string;
}

export interface RuleMeta {
  id: string;
  check: string;
  area: Area;
  severity: Severity;
  profiles: Profile[];
  section: string;
  title: string;
  detects: string;
  notFlagged: string;
  bad: string;
  good: string;
  also?: { id: string; check: string }[];
}

export interface Report {
  (at: Position | undefined, message: string): void;
}

export interface PageRule extends RuleMeta {
  scope: "page";
  run(page: Page, ctx: RuleContext, report: Report): void;
}

export interface SiteReport {
  (file: string | null, at: Position | undefined, message: string): void;
}

export interface SiteRule extends RuleMeta {
  scope: "site";
  run(pages: Page[], ctx: RuleContext, report: SiteReport): void;
}

export type Rule = PageRule | SiteRule;

export interface RuleContext {
  config: import("./config.js").Config;
  options: Record<string, unknown>;
}
