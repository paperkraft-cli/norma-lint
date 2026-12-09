import type { Config } from "./config.js";
import { isFailure, parsePage } from "./parse.js";
import { Switches } from "./suppress.js";
import { toRel } from "./files.js";
import { SEVERITY_RANK, type Finding, type Page, type Position, type Rule, type Severity } from "./types.js";

export interface LintResult {
  findings: Finding[];
  files: number;
  /** Findings hidden by min_level, by severity. */
  hidden: Record<Severity, number>;
}

/** The finding reported when a file cannot be parsed. Every other rule skips that file. */
export const PARSE_RULE = { id: "NL-I006", check: "I6", section: "21.1" };

/**
 * `context` is the rest of the site, read so that cross-page rules see every page
 * when only some files are being checked. Findings are reported for `files` only.
 */
export function lint(files: string[], config: Config, rules: Rule[], sources?: Map<string, string>, context: string[] = []): LintResult {
  const findings: Finding[] = [];
  const pages: Page[] = [];
  const switches = new Map<string, Switches>();
  const requested = new Set(files.map((f) => toRel(config.root, f)));
  const partial = context.some((f) => !requested.has(toRel(config.root, f)));

  for (const file of [...new Set([...files, ...context])]) {
    const rel = toRel(config.root, file);
    const result = parsePage(file, rel, sources?.get(file));
    if (isFailure(result)) {
      if (!requested.has(rel)) continue;
      findings.push({
        rule: PARSE_RULE.id,
        also: [],
        check: PARSE_RULE.check,
        area: "markdown",
        severity: "error",
        file: rel,
        line: result.line,
        column: result.column,
        message: `File could not be parsed: ${result.reason}`,
        section: PARSE_RULE.section,
      });
      continue;
    }
    pages.push(result);
    switches.set(rel, new Switches(result));
  }

  for (const rule of rules) {
    const setting = config.rules.get(rule.id);
    if (!config.areas[rule.area] || setting?.level === "off") continue;
    if (!rule.profiles.includes(config.profile)) continue;
    const severity = (setting?.level as Severity | undefined) ?? rule.severity;
    const ctx = { config, options: setting?.options ?? {} };
    const ids = [rule.id, ...(rule.also ?? []).map((a) => a.id)];

    const add = (file: string | null, at: Position | undefined, message: string) => {
      // On a partial run, keep what belongs to the requested files; site-wide and llms-file findings need a full run.
      if (partial && (file === null || !requested.has(file))) return;
      const line = at?.line ?? 1;
      if (file && switches.get(file)?.isOff(ids, line)) return;
      findings.push({
        rule: rule.id,
        also: ids.slice(1),
        check: rule.check,
        area: rule.area,
        severity,
        file,
        line,
        column: at?.column ?? 1,
        message,
        section: rule.section,
      });
    };

    const crashed = (file: string | null, err: unknown) =>
      findings.push({
        rule: "NL-I000",
        also: [],
        check: "",
        area: rule.area,
        severity: "error",
        file,
        line: 1,
        column: 1,
        message: `${rule.id} failed on this file: ${(err as Error).message}. Please report it.`,
        section: "",
      });
    if (rule.scope === "page") {
      for (const page of pages) {
        if (!requested.has(page.rel)) continue;
        try {
          rule.run(page, ctx, (at, message) => add(page.rel, at, message));
        } catch (err) {
          crashed(page.rel, err);
        }
      }
    } else {
      try {
        rule.run(pages, ctx, add);
      } catch (err) {
        crashed(null, err);
      }
    }
  }

  const hidden: Record<Severity, number> = { error: 0, warning: 0, suggestion: 0 };
  const shown = findings.filter((f) => {
    if (SEVERITY_RANK[f.severity] >= SEVERITY_RANK[config.minLevel]) return true;
    hidden[f.severity]++;
    return false;
  });

  shown.sort(
    (a, b) =>
      (a.file === null ? 1 : 0) - (b.file === null ? 1 : 0) ||
      (a.file ?? "").localeCompare(b.file ?? "") ||
      a.line - b.line ||
      a.column - b.column ||
      a.rule.localeCompare(b.rule),
  );

  return { findings: shown, files: files.length, hidden };
}
