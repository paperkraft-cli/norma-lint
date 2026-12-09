import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadConfig, type Config } from "../src/config.js";
import { lint } from "../src/engine.js";
import { collectFiles } from "../src/files.js";
import { builtinRules } from "../src/rules/index.js";

const fixture = (name: string) => join(import.meta.dirname, "fixtures", name);

async function lintSite(name: string, tweak: (c: Config) => void = () => {}) {
  const config = loadConfig(fixture(name));
  tweak(config);
  const files = await collectFiles(config, [], fixture(name));
  return lint(files, config, builtinRules).findings;
}

describe("good-site", () => {
  it("has no findings at any level, in any area", async () => {
    expect(await lintSite("good-site")).toEqual([]);
  });
});

describe("bad-site", () => {
  it("triggers every rule", async () => {
    const asWritten = await lintSite("bad-site");
    // Rules that need the other profile, contractions off, no parallel groups or a missing llms-full.txt.
    const otherSetup = await lintSite("bad-site", (c) => {
      c.profile = "M";
      c.raw = {
        ...c.raw,
        language: { contractions: "off" },
        parallel_groups: [],
        llms: { ...(c.raw.llms as object), full: "static/not-there.txt" },
      };
    });
    const fired = new Set([...asWritten, ...otherSetup].map((f) => f.rule));
    const silent = builtinRules.map((r) => r.id).filter((id) => !fired.has(id));
    expect(silent).toEqual([]);
  });

  it("reports the broken MDX file and keeps going", async () => {
    const findings = await lintSite("bad-site");
    expect(findings.filter((f) => f.rule === "NL-I006").map((f) => f.file)).toEqual(["docs/reference/broken.mdx"]);
    expect(findings.some((f) => f.rule === "NL-I000")).toBe(false);
  });
});

describe("checking some files of a site", () => {
  it("judges cross-page rules against the whole site, and reports only the named file", async () => {
    const config = loadConfig(fixture("good-site"));
    const all = await collectFiles(config, [], fixture("good-site"));
    const one = all.filter((f) => f.endsWith("rotate-keys.md"));
    expect(lint(one, config, builtinRules, undefined, all).findings).toEqual([]);
  });

  it("would report false orphans and missing llms entries without that context", async () => {
    const config = loadConfig(fixture("good-site"));
    const all = await collectFiles(config, [], fixture("good-site"));
    const one = all.filter((f) => f.endsWith("rotate-keys.md"));
    expect(lint(one, config, builtinRules).findings.length).toBeGreaterThan(0);
  });

  it("still reports the named file's own cross-page faults", async () => {
    const config = loadConfig(fixture("bad-site"));
    const all = await collectFiles(config, [], fixture("bad-site"));
    const one = all.filter((f) => /docs[\\/]index\.md$/.test(f));
    const findings = lint(one, config, builtinRules, undefined, all).findings;
    expect(findings.every((f) => f.file === "docs/index.md")).toBe(true);
    expect(findings.map((f) => f.rule)).toContain("NL-X007-2");
  });
});
