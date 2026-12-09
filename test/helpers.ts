import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { loadConfig, type Config } from "../src/config.js";
import { lint } from "../src/engine.js";
import { builtinRules } from "../src/rules/index.js";
import type { Finding } from "../src/types.js";

const ROOT = "/virtual";

/** Lint in-memory files with the preset config. Keys are paths under docs/. */
export function lintFiles(
  files: Record<string, string>,
  tweak: (config: Config) => void = () => {},
): Finding[] {
  const config = loadConfig(join(import.meta.dirname, "..", "presets"));
  config.root = ROOT;
  config.normaDir = null;
  config.minLevel = "suggestion";
  tweak(config);
  const sources = new Map(Object.entries(files).map(([p, s]) => [join(ROOT, "docs", p), s]));
  return lint([...sources.keys()], config, builtinRules, sources).findings;
}

/** Findings for one rule on one page. */
export function run(rule: string, source: string, opts: { file?: string; tweak?: (c: Config) => void } = {}): Finding[] {
  return lintFiles({ [opts.file ?? "page.md"]: source }, opts.tweak).filter((f) => f.rule === rule);
}

export const page = (body: string, fm = "title: Test page") => `---\n${fm}\n---\n\n${body}\n`;

/** Lint real files written to a temporary folder, for rules that read files other than pages (llms.txt). */
export function lintDisk(files: Record<string, string>, tweak: (config: Config) => void = () => {}): Finding[] {
  const root = mkdtempSync(join(tmpdir(), "norma-"));
  for (const [path, body] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), body);
  }
  const config = loadConfig(join(import.meta.dirname, "..", "presets"));
  config.root = root;
  config.normaDir = null;
  config.minLevel = "suggestion";
  tweak(config);
  const pages = Object.keys(files).filter((p) => /\.mdx?$/.test(p)).map((p) => join(root, p));
  return lint(pages, config, builtinRules).findings;
}
