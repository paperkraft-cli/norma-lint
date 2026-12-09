import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";

/** Folders that hold Norma's defaults. Settings and vocabulary belong to the project and are never updated. */
const DEFAULT_FOLDERS = ["lists", "templates", "rules"];
const MANIFEST = ".defaults.json";

const hash = (path: string) => createHash("sha256").update(readFileSync(path)).digest("hex");

function walk(dir: string, base = dir): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full, base) : [relative(base, full).split(sep).join("/")];
  });
}

function defaultFiles(presetDir: string): string[] {
  return DEFAULT_FOLDERS.flatMap((folder) => walk(join(presetDir, folder)).map((f) => `${folder}/${f}`));
}

/** Records the defaults as written, so a later update can tell an edited file from an untouched one. */
export function writeManifest(target: string, presetDir: string): void {
  const files = Object.fromEntries(defaultFiles(presetDir).filter((f) => existsSync(join(target, f))).map((f) => [f, hash(join(target, f))]));
  writeFileSync(join(target, MANIFEST), `${JSON.stringify({ files }, null, 2)}\n`);
}

export function createNormaDir(target: string, presetDir: string, profile: string, docs: string): void {
  cpSync(presetDir, target, { recursive: true, force: true });
  const yamlPath = join(target, "norma.yaml");
  const yaml = readFileSync(yamlPath, "utf8")
    .replace(/^style_profile: \S+/m, `style_profile: ${profile}`)
    .replace(/^include: .*$/m, `include: ["${docs}"]`);
  writeFileSync(yamlPath, yaml);
  writeManifest(target, presetDir);
}

export interface UpdateResult {
  added: string[];
  updated: string[];
  kept: string[];
  same: number;
}

/**
 * Brings lists and templates up to the installed version's defaults. A file is replaced
 * only when it still matches what an earlier init or update wrote. Edited files are kept,
 * unless `overwrite` is set. norma.yaml, vocab/ and ignore.txt are never touched.
 */
export function updateNormaDir(target: string, presetDir: string, overwrite = false): UpdateResult {
  const manifestPath = join(target, MANIFEST);
  const recorded: Record<string, string> = existsSync(manifestPath) ? (JSON.parse(readFileSync(manifestPath, "utf8")).files ?? {}) : {};
  const result: UpdateResult = { added: [], updated: [], kept: [], same: 0 };
  for (const file of defaultFiles(presetDir)) {
    const from = join(presetDir, file);
    const to = join(target, file);
    if (!existsSync(to)) {
      mkdirSync(dirname(to), { recursive: true });
      cpSync(from, to);
      result.added.push(file);
    } else if (hash(to) === hash(from)) {
      result.same++;
    } else if (overwrite || recorded[file] === hash(to)) {
      cpSync(from, to);
      result.updated.push(file);
    } else {
      result.kept.push(file);
    }
  }
  // Kept files keep their old fingerprint, so they stay "edited" on the next update too.
  const files: Record<string, string> = {};
  for (const file of defaultFiles(presetDir)) {
    if (!existsSync(join(target, file))) continue;
    files[file] = result.kept.includes(file) ? (recorded[file] ?? "") : hash(join(target, file));
  }
  writeFileSync(manifestPath, `${JSON.stringify({ files }, null, 2)}\n`);
  return result;
}
