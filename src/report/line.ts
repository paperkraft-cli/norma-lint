import type { LintResult } from "../engine.js";

/**
 * One finding per line, as file:line:column, which editors and terminals turn into a link:
 *   docs/a.md:12:4: warning: Avoid "Please": delete it. [NL-W004]
 */
export function formatLine(result: LintResult): string {
  return result.findings
    .map((f) => {
      const where = f.file === null ? "(site)" : `${f.file}:${f.line}:${f.column}`;
      return `${where}: ${f.severity}: ${f.message} [${[f.rule, ...f.also].join(", ")}]`;
    })
    .join("\n");
}
