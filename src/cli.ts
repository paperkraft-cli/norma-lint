#!/usr/bin/env node
import { cpSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { Command, Option } from "commander";
import pc from "picocolors";
import { ConfigError, loadConfig, PRESET_DIR } from "./config.js";
import { lint } from "./engine.js";
import { collectFiles } from "./files.js";
import { formatJson } from "./report/json.js";
import { formatLine } from "./report/line.js";
import { formatText } from "./report/text.js";
import { builtinRules, findRule } from "./rules/index.js";
import type { Severity } from "./types.js";

const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as { version: string };

const EXIT = { clean: 0, findings: 1, failure: 2 } as const;

const program = new Command()
  .name("norma-lint")
  .description("Check docs against Norma, the Paperkraft Docs Standard.")
  .version(pkg.version);

program
  .command("lint", { isDefault: true })
  .description("Check Markdown and MDX files.")
  .argument("[paths...]", "files or folders; default: the include patterns in norma.yaml")
  .addOption(new Option("-f, --format <format>", "output format").choices(["text", "line", "json"]).default("text"))
  .addOption(new Option("--min-level <level>", "lowest severity to show").choices(["error", "warning", "suggestion"]))
  .option("--max-warnings <n>", "fail when there are more warnings than this", (v) => Number.parseInt(v, 10))
  .option("-c, --config <dir>", "path to a .norma folder")
  .action(async (paths: string[], opts: { format: string; minLevel?: Severity; maxWarnings?: number; config?: string }) => {
    const began = performance.now();
    const config = loadConfig(process.cwd(), opts.config);
    if (opts.minLevel) config.minLevel = opts.minLevel;
    warnUnknownRules(config);
    const files = await collectFiles(config, paths, process.cwd());
    if (files.length === 0) {
      const where = paths.length
        ? paths.join(", ")
        : `${config.include.join(", ")} (include in ${config.normaDir ? ".norma/norma.yaml" : "the default settings"})`;
      throw new Error(`No Markdown or MDX files match ${where}.`);
    }
    // With named paths, the rest of the site is still read so cross-page rules judge against every page.
    const context = paths.length ? await collectFiles(config, [], process.cwd()) : [];
    const result = lint(files, config, builtinRules, undefined, context);
    const seconds = (performance.now() - began) / 1000;
    if (opts.format === "json") console.log(formatJson(result, config, pkg.version));
    else if (opts.format === "line") {
      const lines = formatLine(result);
      if (lines) console.log(lines);
    } else console.log(formatText(result, config, seconds));

    const errors = result.findings.filter((f) => f.severity === "error").length;
    const warnings = result.findings.filter((f) => f.severity === "warning").length;
    const tooMany = opts.maxWarnings !== undefined && warnings > opts.maxWarnings;
    process.exitCode = errors > 0 || tooMany ? EXIT.findings : EXIT.clean;
  });

/** A rule ID in norma.yaml that no rule answers to is almost always a typo. */
function warnUnknownRules(config: ReturnType<typeof loadConfig>): void {
  for (const id of config.rules.keys()) {
    if (!findRule(builtinRules, id)) {
      console.error(pc.yellow(`norma.yaml: no rule ${id}. Run "norma-lint rules" to list them.`));
    }
  }
}

program
  .command("rules")
  .description("List every rule, its severity and whether it is on.")
  .option("-c, --config <dir>", "path to a .norma folder")
  .action((opts: { config?: string }) => {
    const config = loadConfig(process.cwd(), opts.config);
    for (const rule of builtinRules) {
      const setting = config.rules.get(rule.id);
      const off = setting?.level === "off" || !config.areas[rule.area] || !rule.profiles.includes(config.profile);
      const level = off ? "off" : (setting?.level ?? rule.severity);
      const ids = [rule.id, ...(rule.also ?? []).map((a) => a.id)].join(", ");
      console.log(`${ids.padEnd(20)} ${level.padEnd(11)} ${rule.area.padEnd(12)} ${rule.title}`);
    }
  });

program
  .command("explain")
  .description("Explain one rule, with examples.")
  .argument("<rule>", "rule ID, such as NL-C001")
  .action((id: string) => {
    const rule = findRule(builtinRules, id);
    if (!rule) {
      console.error(`No rule ${id}. Run "norma-lint rules" to list them.`);
      process.exitCode = EXIT.failure;
      return;
    }
    const checks = [rule.check, ...(rule.also ?? []).map((a) => a.check)].join(", ");
    const indent = (s: string) => s.split("\n").map((l) => `     ${l}`).join("\n");
    console.log(
      [
        `${pc.bold(rule.id)}  ${rule.title}`,
        pc.dim(`${rule.severity} · profiles ${rule.profiles.join(", ")} · ${rule.area} · Norma check ${checks} · Section ${rule.section}`),
        "",
        rule.detects,
        "",
        `  ${pc.red("✗")}`,
        indent(rule.bad),
        `  ${pc.green("✓")}`,
        indent(rule.good),
        "",
        `Not flagged: ${rule.notFlagged}`,
      ].join("\n"),
    );
  });

program
  .command("init")
  .description("Create a .norma folder with Norma's defaults.")
  .addOption(new Option("-p, --profile <profile>", "style profile").choices(["G", "M"]).default("G"))
  .option("-d, --docs <glob>", "files to lint", "docs/**/*.{md,mdx}")
  .option("--force", "overwrite an existing .norma folder")
  .action((opts: { profile: string; docs: string; force?: boolean }) => {
    const target = resolve(".norma");
    if (existsSync(target) && !opts.force) {
      console.error(".norma already exists. Use --force to overwrite it.");
      process.exitCode = EXIT.failure;
      return;
    }
    cpSync(PRESET_DIR, target, { recursive: true, force: true });
    const yamlPath = join(target, "norma.yaml");
    const yaml = readFileSync(yamlPath, "utf8")
      .replace(/^style_profile: \S+/m, `style_profile: ${opts.profile}`)
      .replace(/^include: .*$/m, `include: ["${opts.docs}"]`);
    writeFileSync(yamlPath, yaml);
    console.log(`Created .norma/ with profile ${opts.profile}. Edit .norma/norma.yaml, then run "norma-lint lint".`);
  });

program.parseAsync().catch((err: unknown) => {
  if (err instanceof ConfigError) console.error(`${pc.red("Config error")} in ${err.file}\n  ${err.message}`);
  else console.error(pc.red((err as Error).message));
  process.exitCode = EXIT.failure;
});
