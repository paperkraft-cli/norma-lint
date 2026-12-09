import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { PRESET_DIR } from "../src/config.js";
import { createNormaDir, updateNormaDir } from "../src/init.js";

function fresh() {
  const target = join(mkdtempSync(join(tmpdir(), "norma-init-")), ".norma");
  createNormaDir(target, PRESET_DIR, "M", "content/**/*.mdx");
  return target;
}

describe("init", () => {
  it("writes the defaults with the chosen profile and files", () => {
    const yaml = readFileSync(join(fresh(), "norma.yaml"), "utf8");
    expect(yaml).toMatch(/^style_profile: M/m);
    expect(yaml).toMatch(/^include: \["content\/\*\*\/\*\.mdx"\]/m);
  });
});

describe("init --update", () => {
  it("changes nothing when everything is current", () => {
    const r = updateNormaDir(fresh(), PRESET_DIR);
    expect([r.added, r.updated, r.kept]).toEqual([[], [], []]);
  });

  it("adds a missing list and replaces an untouched outdated one", () => {
    const target = fresh();
    rmSync(join(target, "lists/praise.txt"));
    // An older default: written by init, recorded in the manifest, never edited by the team.
    writeFileSync(join(target, "lists/link-text.txt"), "here\n");
    const manifest = JSON.parse(readFileSync(join(target, ".defaults.json"), "utf8"));
    manifest.files["lists/link-text.txt"] = createHash("sha256").update("here\n").digest("hex");
    writeFileSync(join(target, ".defaults.json"), JSON.stringify(manifest));
    const r = updateNormaDir(target, PRESET_DIR);
    expect(r.added).toEqual(["lists/praise.txt"]);
    expect(existsSync(join(target, "lists/praise.txt"))).toBe(true);
    expect(r.updated).toEqual(["lists/link-text.txt"]);
    expect(r.kept).toEqual([]);
    expect(readFileSync(join(target, "lists/link-text.txt"), "utf8")).toContain("click here");
  });

  it("keeps a list the team edited, and settings and vocab always", () => {
    const target = fresh();
    writeFileSync(join(target, "lists/praise.txt"), "our-own-word\n");
    writeFileSync(join(target, "vocab/accept.txt"), "Acme\n");
    writeFileSync(join(target, "norma.yaml"), "style_profile: M\n");
    const r = updateNormaDir(target, PRESET_DIR);
    expect(r.kept).toEqual(["lists/praise.txt"]);
    expect(readFileSync(join(target, "lists/praise.txt"), "utf8")).toBe("our-own-word\n");
    expect(readFileSync(join(target, "vocab/accept.txt"), "utf8")).toBe("Acme\n");
    expect(readFileSync(join(target, "norma.yaml"), "utf8")).toBe("style_profile: M\n");
  });

  it("replaces edited lists with --overwrite", () => {
    const target = fresh();
    writeFileSync(join(target, "lists/praise.txt"), "our-own-word\n");
    const r = updateNormaDir(target, PRESET_DIR, true);
    expect(r.updated).toEqual(["lists/praise.txt"]);
    expect(readFileSync(join(target, "lists/praise.txt"), "utf8")).not.toBe("our-own-word\n");
  });
});
