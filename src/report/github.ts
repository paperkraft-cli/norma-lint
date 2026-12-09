import { join, relative, sep } from "node:path";
import type { Config } from "../config.js";
import type { LintResult } from "../engine.js";
import type { Severity } from "../types.js";

const COMMAND: Record<Severity, string> = { error: "error", warning: "warning", suggestion: "notice" };

const data = (s: string) => s.replace(/%/g, "%25").replace(/\r/g, "%0D").replace(/\n/g, "%0A");
const property = (s: string) => data(s).replace(/:/g, "%3A").replace(/,/g, "%2C");

/**
 * GitHub Actions workflow commands. GitHub shows each one as an annotation on the
 * pull request's changed lines. Paths are given from the repository root, which is
 * GITHUB_WORKSPACE on a runner and may sit above the folder that holds .norma/.
 */
export function formatGithub(result: LintResult, config: Config, workspace = process.env.GITHUB_WORKSPACE): string {
  return result.findings
    .map((f) => {
      const title = property([f.rule, ...f.also].join(", "));
      if (f.file === null) return `::${COMMAND[f.severity]} title=${title}::${data(f.message)}`;
      const path = workspace ? relative(workspace, join(config.root, f.file)).split(sep).join("/") : f.file;
      return `::${COMMAND[f.severity]} file=${property(path)},line=${f.line},col=${f.column},title=${title}::${data(f.message)}`;
    })
    .join("\n");
}
