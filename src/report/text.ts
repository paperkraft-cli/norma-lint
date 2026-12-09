import pc from "picocolors";
import type { Config } from "../config.js";
import type { LintResult } from "../engine.js";
import type { Finding, Severity } from "../types.js";
import { plural } from "../rules/util.js";

const COLOR: Record<Severity, (s: string) => string> = {
  error: pc.red,
  warning: pc.yellow,
  suggestion: pc.blue,
};

function ruleLabel(f: Finding): string {
  const ids = [f.rule, ...f.also].join(", ");
  return pc.dim(`${ids} (${f.section})`);
}

export function formatText(result: LintResult, config: Config, seconds: number): string {
  const out: string[] = [];
  const byFile = new Map<string | null, Finding[]>();
  for (const f of result.findings) {
    const list = byFile.get(f.file) ?? [];
    list.push(f);
    byFile.set(f.file, list);
  }

  for (const [file, findings] of byFile) {
    out.push(file === null ? pc.bold("Across the site") : pc.underline(file));
    const rows = findings.map((f) => ({
      where: file === null ? "" : `${f.line}:${f.column}`,
      severity: f.severity,
      message: f.message,
      label: ruleLabel(f),
    }));
    const whereWidth = Math.max(...rows.map((r) => r.where.length));
    const msgWidth = Math.min(Math.max(...rows.map((r) => r.message.length)), 100);
    for (const r of rows) {
      const sev = COLOR[r.severity](r.severity.padEnd(10));
      out.push(`  ${pc.dim(r.where.padEnd(whereWidth))}  ${sev}  ${r.message.padEnd(msgWidth)}  ${r.label}`);
    }
    out.push("");
  }

  const count = (s: Severity) => result.findings.filter((f) => f.severity === s).length;
  const [errors, warnings, suggestions] = [count("error"), count("warning"), count("suggestion")];
  const files = `${plural(result.files, "file")} (${seconds.toFixed(1)} s)`;
  if (errors + warnings + suggestions === 0) {
    out.push(pc.green(`✔ No problems in ${files}`));
  } else {
    const parts = [plural(errors, "error"), plural(warnings, "warning"), plural(suggestions, "suggestion")];
    const mark = errors > 0 ? pc.red("✖") : pc.yellow("!");
    out.push(`${mark} ${parts.join(" · ")} in ${files}`);
  }
  const hidden = result.hidden.suggestion + result.hidden.warning;
  const notes = [`Profile ${config.profile}`, `Norma ${config.standard}`];
  if (hidden > 0) notes.push(`${plural(hidden, "finding")} below min_level not shown`);
  const firstRule = result.findings[0]?.rule;
  if (firstRule) notes.push(`Run "norma-lint explain ${firstRule}" for details`);
  out.push(pc.dim(`  ${notes.join(" · ")}`));
  return out.join("\n");
}
