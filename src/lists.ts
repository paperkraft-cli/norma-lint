import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import YAML from "yaml";

/**
 * Word lists live in the project's .norma/ folder. A list the project does not
 * have falls back to the preset copy, so an upgrade that adds a list does not
 * break an older .norma/ folder.
 */
export class Lists {
  private cache = new Map<string, unknown>();

  constructor(
    private projectDir: string | null,
    private presetDir: string,
  ) {}

  private read(name: string): string {
    const own = this.projectDir ? join(this.projectDir, name) : null;
    const file = own && existsSync(own) ? own : join(this.presetDir, name);
    return readFileSync(file, "utf8").replace(/^﻿/, "");
  }

  private entries(name: string): string[] {
    return this.read(name)
      .split(/\r?\n/)
      .filter((line) => line.trim() !== "" && !line.trimStart().startsWith("#"));
  }

  /** Plain entries, trimmed. */
  words(name: string): string[] {
    return this.memo(`w:${name}`, () => this.entries(name).map((line) => line.trim()));
  }

  /** Regular expressions, one per line. Trailing spaces are part of the pattern. */
  patterns(name: string): RegExp[] {
    return this.memo(`p:${name}`, () => this.entries(name).map((line) => new RegExp(line)));
  }

  yaml<T>(name: string): T {
    return this.memo(`y:${name}`, () => YAML.parse(this.read(name)) as T);
  }

  private memo<T>(key: string, load: () => T): T {
    if (!this.cache.has(key)) this.cache.set(key, load());
    return this.cache.get(key) as T;
  }
}
