import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import YAML from "yaml";
import { Lists } from "./lists.js";
import type { Area, Profile, Severity } from "./types.js";

export const PRESET_DIR = fileURLToPath(new URL("../presets/.norma", import.meta.url));
export const NORMA_VERSION = "1.7";

const AREAS: Area[] = ["prose", "markdown", "structure", "consistency", "llms"];
const LEVELS = ["off", "suggestion", "warning", "error"] as const;

export type RuleSetting = { level?: Severity | "off"; options: Record<string, unknown> };

export interface Config {
  /** Directory that holds .norma/, or the working directory when there is none. */
  root: string;
  /** The .norma/ folder, or null when running on presets alone. */
  normaDir: string | null;
  standard: string;
  profile: Profile;
  platform: string;
  productName: string;
  include: string[];
  minLevel: Severity;
  areas: Record<Area, boolean>;
  rules: Map<string, RuleSetting>;
  lists: Lists;
  raw: Record<string, unknown>;
}

export class ConfigError extends Error {
  constructor(
    public file: string,
    message: string,
  ) {
    super(message);
  }
}

/** Search upward from `start` for a .norma/ folder. */
export function findNormaDir(start: string): string | null {
  let dir = resolve(start);
  for (;;) {
    if (existsSync(join(dir, ".norma", "norma.yaml"))) return join(dir, ".norma");
    const parent = dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

export function loadConfig(start: string, explicit?: string): Config {
  const normaDir = explicit ? resolve(explicit) : findNormaDir(start);
  if (explicit && !existsSync(join(normaDir!, "norma.yaml"))) {
    throw new ConfigError(join(normaDir!, "norma.yaml"), "No norma.yaml in this folder.");
  }
  const file = join(normaDir ?? PRESET_DIR, "norma.yaml");
  let raw: Record<string, unknown>;
  try {
    raw = (YAML.parse(readFileSync(file, "utf8")) ?? {}) as Record<string, unknown>;
  } catch (err) {
    throw new ConfigError(file, `norma.yaml is not valid YAML: ${(err as Error).message}`);
  }
  if (typeof raw !== "object" || Array.isArray(raw)) {
    throw new ConfigError(file, "norma.yaml must be a mapping of settings.");
  }
  return build(raw, file, normaDir, normaDir ? dirname(normaDir) : resolve(start));
}

function build(raw: Record<string, unknown>, file: string, normaDir: string | null, root: string): Config {
  const fail = (msg: string): never => {
    throw new ConfigError(file, msg);
  };

  const profile = raw.style_profile ?? "G";
  if (profile !== "G" && profile !== "M") fail(`style_profile must be G or M, not "${profile}".`);

  const minLevel = raw.min_level ?? "warning";
  if (!["error", "warning", "suggestion"].includes(minLevel as string)) {
    fail(`min_level must be error, warning or suggestion, not "${minLevel}".`);
  }

  const include = raw.include ?? ["docs/**/*.{md,mdx}"];
  if (!Array.isArray(include) || include.some((g) => typeof g !== "string")) {
    fail("include must be a list of file patterns.");
  }

  const areas = Object.fromEntries(AREAS.map((a) => [a, true])) as Record<Area, boolean>;
  const rawAreas = (raw.areas ?? {}) as Record<string, unknown>;
  for (const [name, value] of Object.entries(rawAreas)) {
    if (!AREAS.includes(name as Area)) fail(`areas: unknown area "${name}". Areas are ${AREAS.join(", ")}.`);
    areas[name as Area] = value !== false && value !== "off";
  }

  const rules = new Map<string, RuleSetting>();
  for (const [id, value] of Object.entries((raw.rules ?? {}) as Record<string, unknown>)) {
    if (!/^[A-Z][A-Z0-9]*-[A-Z0-9-]+$/.test(id)) fail(`rules: "${id}" is not a rule ID such as NL-C001.`);
    if (typeof value === "string" || value === false) {
      const level = value === false ? "off" : value;
      if (!LEVELS.includes(level as (typeof LEVELS)[number])) {
        fail(`rules: ${id} must be off, suggestion, warning or error, not "${value}".`);
      }
      rules.set(id, { level: level as RuleSetting["level"], options: {} });
    } else if (value && typeof value === "object") {
      const { level, ...options } = value as Record<string, unknown>;
      if (level !== undefined && !LEVELS.includes(level as (typeof LEVELS)[number])) {
        fail(`rules: ${id}.level must be off, suggestion, warning or error.`);
      }
      rules.set(id, { level: level as RuleSetting["level"], options });
    } else {
      fail(`rules: ${id} needs a level (off, suggestion, warning, error) or a mapping of options.`);
    }
  }

  return {
    root,
    normaDir,
    standard: String(raw.standard ?? NORMA_VERSION),
    profile: profile as Profile,
    platform: String(raw.platform ?? ""),
    productName: String(raw.product_name ?? ""),
    include: include as string[],
    minLevel: minLevel as Severity,
    areas,
    rules,
    lists: new Lists(normaDir, PRESET_DIR),
    raw,
  };
}
