import type { Config } from "../config.js";
import type { LintResult } from "../engine.js";

/** Stable JSON output. Fields are only ever added; changing or removing one is a major version. */
export function formatJson(result: LintResult, config: Config, toolVersion: string): string {
  const count = (s: string) => result.findings.filter((f) => f.severity === s).length;
  return JSON.stringify(
    {
      schema: 1,
      tool: { name: "norma-lint", version: toolVersion },
      standard: config.standard,
      profile: config.profile,
      files: result.files,
      summary: { error: count("error"), warning: count("warning"), suggestion: count("suggestion"), hidden: result.hidden },
      findings: result.findings,
    },
    null,
    2,
  );
}
