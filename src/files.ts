import { existsSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";
import ignore from "ignore";
import { glob } from "tinyglobby";
import type { Config } from "./config.js";

const DOC_GLOB = "**/*.{md,mdx}";

/** Files to lint: the given paths, or the config's include patterns, minus ignore.txt. */
export async function collectFiles(config: Config, paths: string[], cwd: string): Promise<string[]> {
  const found = new Set<string>();
  if (paths.length === 0) {
    for (const file of await glob(config.include, { cwd: config.root, absolute: true, ignore: ["**/node_modules/**"] })) {
      found.add(file);
    }
  } else {
    for (const p of paths) {
      const abs = resolve(cwd, p);
      if (!existsSync(abs)) throw new Error(`No such file or folder: ${p}`);
      if (statSync(abs).isDirectory()) {
        for (const file of await glob(DOC_GLOB, { cwd: abs, absolute: true, ignore: ["**/node_modules/**"] })) {
          found.add(file);
        }
      } else if (/\.mdx?$/i.test(abs)) {
        found.add(abs);
      } else {
        throw new Error(`Not a Markdown or MDX file: ${p}`);
      }
    }
  }

  const ig = ignore();
  const ignoreFile = config.normaDir ? join(config.normaDir, "ignore.txt") : null;
  if (ignoreFile && existsSync(ignoreFile)) ig.add(readFileSync(ignoreFile, "utf8"));

  return [...found]
    .map((file) => resolve(file))
    .filter((file) => {
      const rel = toRel(config.root, file);
      return rel.startsWith("..") || !ig.ignores(rel);
    })
    .sort();
}

export function toRel(root: string, file: string): string {
  return relative(root, file).split(sep).join("/");
}
