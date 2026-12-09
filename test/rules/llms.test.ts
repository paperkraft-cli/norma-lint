import { describe, expect, it } from "vitest";
import type { Config } from "../../src/config.js";
import { lintDisk } from "../helpers.js";

const pg = (title: string, body = "Text.") => `---\ntitle: ${title}\n---\n\n${body}\n`;
const set = (llms: Record<string, unknown>) => (c: Config) => (c.raw = { ...c.raw, llms: { ...((c.raw.llms as object) ?? {}), ...llms } });

const pages = {
  "docs/index.md": pg("Home", "Welcome."),
  "docs/get-started.md": pg("Get started", "Install it.\n\n## Install\n\n```sh\nnpm i acme\n```\n\nDone."),
  "docs/guides/keys.md": pg("Keys", "Keys expire.\n\n## Rotate\n\nRotate them.\n\n## Verify\n\nCheck them."),
};
const TXT = `# Acme\n\n> Docs for Acme.\n\n## Docs\n\n- [Home](https://docs.acme.com/docs/index.md): Start here.\n- [Get started](https://docs.acme.com/docs/get-started.md): Install Acme.\n- [Keys](https://docs.acme.com/docs/guides/keys.md): Rotate keys.\n`;
const FULL = `# Home\nSource: https://docs.acme.com/docs/index.md\n\nWelcome.\n\n# Get started\nSource: https://docs.acme.com/docs/get-started.md\n\nInstall it.\n\n## Install\n\n\`\`\`sh\nnpm i acme\n\`\`\`\n\nDone.\n\n# Keys\nSource: https://docs.acme.com/docs/guides/keys.md\n\nKeys expire.\n\n## Rotate\n\nRotate them.\n\n## Verify\n\nCheck them.\n`;
const files = (txt: string | null = TXT, full: string | null = FULL) => ({
  ...pages,
  ...(txt === null ? {} : { "static/llms.txt": txt }),
  ...(full === null ? {} : { "static/llms-full.txt": full }),
});
const llmsFindings = (f: Record<string, string>, tweak?: (c: Config) => void) => lintDisk(f, tweak).filter((x) => x.area === "llms");
const rule = (id: string, f: Record<string, string>, tweak?: (c: Config) => void) => llmsFindings(f, tweak).filter((x) => x.rule === id);

describe("a correct pair of llms files", () => {
  it("has no llms findings", () => {
    expect(llmsFindings(files())).toEqual([]);
  });
});

describe("enabled: auto", () => {
  it("checks nothing when neither file exists", () => {
    expect(llmsFindings(files(null, null))).toEqual([]);
  });
  it("requires llms.txt when enabled is true", () => {
    expect(rule("NL-LLM001", files(null, null), set({ enabled: true }))).toHaveLength(1);
  });
  it("is silent when switched off", () => {
    expect(llmsFindings(files("not llms", null), set({ enabled: false }))).toEqual([]);
  });
});

describe("NL-LLM001 format", () => {
  it.each([
    ["no H1", TXT.replace("# Acme\n", "")],
    ["two H1s", TXT + "\n# Again\n"],
    ["a bad entry", TXT + "- Keys: /docs/guides/keys\n"],
  ])("flags %s", (_, txt) => {
    expect(rule("NL-LLM001", files(txt, null)).length).toBeGreaterThan(0);
  });
});

describe("NL-LLM002 dead entries", () => {
  it("flags an entry for a missing page", () => {
    expect(rule("NL-LLM002", files(TXT + "- [Old](https://docs.acme.com/docs/old.md): Gone.\n", null))).toHaveLength(1);
  });
  it("allows external links in the Optional section", () => {
    expect(rule("NL-LLM002", files(TXT + "\n## Optional\n\n- [Blog](https://blog.acme.com/x): Posts.\n", null))).toEqual([]);
  });
  it("understands relative URLs", () => {
    expect(rule("NL-LLM002", files("# Acme\n\n## Docs\n\n- [Keys](/docs/guides/keys): Rotate keys.\n", null))).toEqual([]);
  });
});

describe("NL-LLM003 order", () => {
  it("flags entries out of folder order", () => {
    const txt = "# Acme\n\n## Docs\n\n- [Keys](/docs/guides/keys): K.\n- [Home](/docs/index): H.\n- [Get started](/docs/get-started): G.\n";
    expect(rule("NL-LLM003", files(txt, null), set({ order: "folders" })).length).toBeGreaterThan(0);
  });
  it("does not check order unless llms.order is set", () => {
    const txt = "# Acme\n\n## Docs\n\n- [Keys](/docs/guides/keys): K.\n- [Home](/docs/index): H.\n";
    expect(rule("NL-LLM003", files(txt, null))).toEqual([]);
  });
  it("accepts folder order", () => {
    expect(rule("NL-LLM003", files(TXT, null), set({ order: "folders" }))).toEqual([]);
  });
});

describe("NL-D011 coverage", () => {
  it("flags a page missing from llms.txt", () => {
    const f = rule("NL-D011", files(TXT.replace(/- \[Keys\].*\n/, ""), null));
    expect(f.map((x) => x.file)).toEqual(["docs/guides/keys.md"]);
  });
  it("flags an entry with no description", () => {
    expect(rule("NL-D011", files(TXT.replace(": Rotate keys.", ""), null))).toHaveLength(1);
  });
});

describe("NL-LLM010 llms-full.txt exists", () => {
  it("flags a missing file when full_enabled is true", () => {
    expect(rule("NL-LLM010", files(TXT, null), set({ full_enabled: true }))).toHaveLength(1);
  });
  it("is silent on auto", () => {
    expect(rule("NL-LLM010", files(TXT, null))).toEqual([]);
  });
});

describe("NL-LLM011 same pages", () => {
  it("flags a page missing from llms-full.txt", () => {
    const full = FULL.slice(0, FULL.indexOf("# Keys"));
    expect(rule("NL-LLM011", files(TXT, full))).toHaveLength(1);
  });
  it("flags a page only in llms-full.txt", () => {
    expect(rule("NL-LLM011", files(TXT.replace(/- \[Keys\].*\n/, ""), FULL))).toHaveLength(1);
  });
});

describe("NL-LLM012 order matches llms.txt", () => {
  it("flags a different order", () => {
    const keys = FULL.slice(FULL.indexOf("# Keys"));
    const rest = FULL.slice(0, FULL.indexOf("# Keys"));
    expect(rule("NL-LLM012", files(TXT, keys + "\n" + rest))).toHaveLength(1);
  });
});

describe("NL-LLM013 complete pages", () => {
  it.each([
    ["a missing heading", FULL.replace("## Verify\n\nCheck them.\n", "")],
    ["a missing code block", FULL.replace("```sh\nnpm i acme\n```\n\n", "")],
  ])("flags %s", (_, full) => {
    expect(rule("NL-LLM013", files(TXT, full))).toHaveLength(1);
  });
  it("ignores escaping and spacing", () => {
    expect(rule("NL-LLM013", files(TXT, FULL.replace("## Rotate", "##   Rotate")))).toEqual([]);
  });
});

describe("NL-LLM014 truncation", () => {
  it.each([
    ["a page cut mid-sentence", FULL.replace("Check them.\n", "Check th\n")],
    ["a truncation marker", FULL.replace("Welcome.", "Welcome.\n\n[truncated]")],
    ["an ellipsis line", FULL.replace("Welcome.", "Welcome.\n\n...")],
  ])("flags %s", (_, full) => {
    expect(rule("NL-LLM014", files(TXT, full)).length).toBeGreaterThan(0);
  });
  it("allows ellipses in code and pages that end with a list", () => {
    const full = FULL.replace("npm i acme", "npm i acme\n...").replace("Check them.", "- one\n- two");
    expect(rule("NL-LLM014", files(TXT, full))).toEqual([]);
  });
});

describe("NL-LLM015 leftover MDX", () => {
  it.each([
    ["an import line", FULL.replace("Welcome.", "import Tabs from '@theme/Tabs';\n\nWelcome.")],
    ["a component tag", FULL.replace("Welcome.", "<Tabs>\nWelcome.\n</Tabs>")],
    ["an MDX comment", FULL.replace("Welcome.", "{/* note */} Welcome.")],
  ])("flags %s", (_, full) => {
    expect(rule("NL-LLM015", files(TXT, full)).length).toBeGreaterThan(0);
  });
  it.each([
    ["inline code", FULL.replace("Welcome.", "Use `<Tabs>` here.")],
    ["a code block", FULL.replace("npm i acme", "import x from 'y'")],
    ["lowercase HTML", FULL.replace("Welcome.", "Welcome.<br>")],
  ])("does not flag %s", (_, full) => {
    expect(rule("NL-LLM015", files(TXT, full))).toEqual([]);
  });
});

describe("NL-LLM016 code fences", () => {
  it("flags a fence left open before the next page", () => {
    const full = FULL.replace("npm i acme\n```\n", "npm i acme\n");
    expect(rule("NL-LLM016", files(TXT, full)).length).toBeGreaterThan(0);
  });
  it("flags a fence never closed at the end", () => {
    expect(rule("NL-LLM016", files(TXT, FULL + "\n```sh\nnpm test\n"))).toHaveLength(1);
  });
  it("accepts a longer closing fence", () => {
    expect(rule("NL-LLM016", files(TXT, FULL.replace("npm i acme\n```", "npm i acme\n````")))).toEqual([]);
  });
});
