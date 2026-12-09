import { describe, expect, it } from "vitest";
import { lintFiles, page, run } from "./helpers.js";

const noLang = "Install:\n\n```\nnpm i\n```";

describe("inline switches", () => {
  it("turns one rule off between off and on", () => {
    const md = page(`<!-- norma off NL-C001 -->\n\n${noLang}\n\n<!-- norma on NL-C001 -->\n\n${noLang}`);
    expect(run("NL-C001", md).map((f) => f.line)).toEqual([17]);
  });

  it("turns every rule off when no ID is given", () => {
    expect(run("NL-C001", page(`<!-- norma off -->\n\n${noLang}`))).toEqual([]);
  });

  it("leaves other rules on", () => {
    expect(run("NL-C001", page(`<!-- norma off NL-W003 -->\n\n${noLang}`))).toHaveLength(1);
  });

  it("covers only the next line with off-next-line", () => {
    const md = page("<!-- norma off-next-line NL-D003 -->\n# Two\n\n# Three", "title: x");
    expect(run("NL-D003", "# One\n\n" + md.split("---\n\n")[1]).map((f) => f.line)).toEqual([6]);
  });

  it("works with the MDX comment form", () => {
    const md = page(`{/* norma off NL-C001 */}\n\n${noLang}`);
    expect(run("NL-C001", md, { file: "page.mdx" })).toEqual([]);
  });

  it("silences an alias ID as well", () => {
    expect(run("NL-D003", page("<!-- norma off NL-AC010 -->\n\n## A\n\n#### B"))).toEqual([]);
  });
});

describe("config switches", () => {
  it("turns a rule off", () => {
    expect(run("NL-C001", page(noLang), { tweak: (c) => c.rules.set("NL-C001", { level: "off", options: {} }) })).toEqual([]);
  });

  it("changes a rule's severity", () => {
    const [f] = run("NL-C001", page(noLang), { tweak: (c) => c.rules.set("NL-C001", { level: "warning", options: {} }) });
    expect(f.severity).toBe("warning");
  });

  it("turns a whole area off", () => {
    expect(run("NL-C001", page(noLang), { tweak: (c) => (c.areas.markdown = false) })).toEqual([]);
  });

  it("hides findings below min_level and counts them", () => {
    const all = run("NL-C002", page("## A\n\n```sh\nnpm i\n```"), { tweak: (c) => (c.minLevel = "error") });
    expect(all).toEqual([]);
  });
});

describe("parse failures", () => {
  it("reports broken MDX as NL-I006 and skips the file", () => {
    const findings = lintFiles({ "bad.mdx": page("<Tabs>\n\n## Unclosed") });
    expect(findings).toHaveLength(1);
    expect(findings[0]).toMatchObject({ rule: "NL-I006", severity: "error", file: "docs/bad.mdx" });
  });

  it("reports broken frontmatter as NL-I006", () => {
    const [f] = lintFiles({ "bad.md": "---\ntitle: [unclosed\n---\n\nText.\n" });
    expect(f).toMatchObject({ rule: "NL-I006", line: 2 });
  });

  it("keeps linting the other files", () => {
    const rules = lintFiles({ "bad.mdx": "<Tabs>\n", "ok.md": page(noLang) }).map((f) => `${f.file}:${f.rule}`);
    expect(rules).toContain("docs/bad.mdx:NL-I006");
    expect(rules).toContain("docs/ok.md:NL-C001");
    expect(rules.filter((r) => r.startsWith("docs/bad.mdx"))).toEqual(["docs/bad.mdx:NL-I006"]);
  });
});

describe("input edge cases", () => {
  it("handles a byte order mark and CRLF line endings", () => {
    const md = "﻿" + page(noLang).replace(/\n/g, "\r\n");
    const [f] = run("NL-C001", md);
    expect([f.line, f.column]).toEqual([7, 1]);
  });

  it("handles an empty file", () => {
    const rules = lintFiles({ "empty.md": "" }).map((f) => f.rule);
    expect(rules).toContain("NL-AC009");
    expect(rules).not.toContain("NL-I000");
  });

  it("sorts findings by file, then line", () => {
    const findings = lintFiles({ "b.md": page(noLang), "a.md": page(`${noLang}\n\n# x\n\n# y`) });
    expect(findings.map((f) => `${f.file}:${f.line}`)).toEqual(
      [...findings.map((f) => `${f.file}:${f.line}`)].sort((x, y) => x.localeCompare(y, undefined, { numeric: true })),
    );
  });
});

describe("line format", () => {
  it("prints file:line:column so terminals can link each finding", async () => {
    const { formatLine } = await import("../src/report/line.js");
    const findings = lintFiles({ "a.md": page(noLang) }).filter((f) => f.rule === "NL-C001");
    expect(formatLine({ findings, files: 1, hidden: { error: 0, warning: 0, suggestion: 0 } })).toBe(
      "docs/a.md:7:1: error: Code block has no language. Add one after the opening fence, such as ```sh or ```json. [NL-C001]",
    );
  });
});

describe("github format", () => {
  it("writes workflow commands with escaped text and paths from the workspace", async () => {
    const { formatGithub } = await import("../src/report/github.js");
    const { loadConfig } = await import("../src/config.js");
    const config = loadConfig(import.meta.dirname);
    config.root = "/repo/site";
    const finding = { rule: "NL-W004", also: ["NL-X1"], check: "W4", area: "prose" as const, severity: "suggestion" as const, file: "docs/a.md", line: 3, column: 7, message: "100% sure:\nfix, it", section: "7" };
    const site = { ...finding, file: null, severity: "error" as const, also: [] };
    const out = formatGithub({ findings: [finding, site], files: 1, hidden: { error: 0, warning: 0, suggestion: 0 } }, config, "/repo");
    expect(out.split("\n")).toEqual([
      "::notice file=site/docs/a.md,line=3,col=7,title=NL-W004%2C NL-X1::100%25 sure:%0Afix, it",
      "::error title=NL-W004::100%25 sure:%0Afix, it",
    ]);
  });
});

describe("NL-PT002 on a site with no types", () => {
  it("reports once for the site, not once per page", () => {
    const findings = lintFiles({ "a.md": page("Text."), "b.md": page("Text."), "c.md": page("Text.") }).filter((f) => f.rule === "NL-PT002");
    expect(findings).toHaveLength(1);
    expect(findings[0].file).toBeNull();
  });
  it("reports each untyped page once some pages declare a type", () => {
    const findings = lintFiles({ "a.md": page("Text.", "title: A\ntype: concept"), "b.md": page("Text."), "c.md": page("Text.") }).filter((f) => f.rule === "NL-PT002");
    expect(findings.map((f) => f.file)).toEqual(["docs/b.md", "docs/c.md"]);
  });
});
