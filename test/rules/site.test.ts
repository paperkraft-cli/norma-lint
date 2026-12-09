import { describe, expect, it } from "vitest";
import type { Config } from "../../src/config.js";
import { lintFiles } from "../helpers.js";

const pg = (title: string, body = "Text.", extra = "") => `---\ntitle: ${title}\n${extra}---\n\n${body}\n`;
const only = (rule: string, files: Record<string, string>, tweak?: (c: Config) => void) => lintFiles(files, tweak).filter((f) => f.rule === rule);
const set = (raw: Record<string, unknown>) => (c: Config) => (c.raw = { ...c.raw, ...raw });

describe("NL-D001 duplicate titles and descriptions", () => {
  it.each([
    [{ "a.md": pg("Keys"), "b.md": pg("Keys") }],
    [{ "a.md": pg("Keys"), "b/c.md": pg("keys") }],
    [{ "a.md": pg("A", "x", "description: Same words.\n"), "b.md": pg("B", "x", "description: Same words.\n") }],
  ])("flags %#", (files) => {
    expect(only("NL-D001", files).length).toBe(2);
  });
  it.each([
    [{ "a.md": pg("Keys"), "b.md": pg("Key rotation") }],
    [{ "a.md": pg("A", "x", "description: One.\n"), "b.md": pg("B", "x", "description: Two.\n") }],
    [{ "a.md": pg("Keys") }],
  ])("does not flag %#", (files) => {
    expect(only("NL-D001", files)).toEqual([]);
  });
});

describe("NL-X007-2 broken internal links", () => {
  it.each([
    [{ "a.md": pg("A", "See [B](./missing.md).") }],
    [{ "a.md": pg("A", "See [B](/docs/nowhere).") }],
    [{ "guide/a.md": pg("A", "See [B](../other/b).") }],
    [{ "a.mdx": pg("A", '<Card href="/gone" title="Gone" />') }],
  ])("flags %#", (files) => {
    expect(only("NL-X007-2", files).length).toBeGreaterThan(0);
  });
  it.each([
    [{ "a.md": pg("A", "See [B](./b.md)."), "b.md": pg("B") }],
    [{ "a.md": pg("A", "See [B](/docs/b)."), "b.md": pg("B") }],
    [{ "guide/a.md": pg("A", "See [B](../other/b#part)."), "other/b.mdx": pg("B") }],
    [{ "a.md": pg("A", "See [site](https://x.com), [top](#top), ![i](img.png) and [pdf](/files/x.pdf).") }],
    [{ "a.md": pg("A", "See [B](/docs/sub)."), "sub/index.md": pg("Sub") }],
    [{ "a.md": pg("A", "See [B](/custom)."), "b.md": pg("B", "x", "slug: /custom\n") }],
    [{ "api/a.md": pg("A", "See [B](guides/b.mdx)."), "guides/b.mdx": pg("B") }],
  ])("does not flag %#", (files) => {
    expect(only("NL-X007-2", files)).toEqual([]);
  });
  it("strips links.base_path", () => {
    const files = { "a.md": pg("A", "See [B](/docs/b)."), "b.md": pg("B") };
    expect(only("NL-X007-2", files, set({ links: { base_path: "/docs" } }))).toEqual([]);
  });
  it("skips links.ignore patterns", () => {
    expect(only("NL-X007-2", { "a.md": pg("A", "See [API](/api/users).") }, set({ links: { ignore: ["docs/api/**", "api/**"] } }))).toEqual([]);
  });
});

describe("NL-X007 orphan pages", () => {
  it("flags a page nothing links to", () => {
    const f = only("NL-X007", { "index.md": pg("Home", "See [A](./a.md)."), "a.md": pg("A"), "b.md": pg("B") });
    expect(f.map((x) => x.file)).toEqual(["docs/b.md"]);
  });
  it("does not flag the home page or entry_pages", () => {
    const f = only("NL-X007", { "index.md": pg("Home"), "b.md": pg("B") }, set({ entry_pages: ["docs/b.md"] }));
    expect(f).toEqual([]);
  });
  it("counts links from components", () => {
    expect(only("NL-X007", { "index.mdx": pg("Home", '<Card href="/docs/a" />'), "a.md": pg("A") })).toEqual([]);
  });
});

describe("NL-X005 parallel groups", () => {
  const conn = (body: string) => pg("Connect", body);
  const ok = "Intro.\n\n## Before you begin\n\nx\n\n## Connect\n\nx\n\n## Verify\n\nx";
  const group = (sections: unknown = "from_first") => set({ parallel_groups: [{ name: "connectors", pages: ["docs/connectors/*.md"], sections, optional: ["Troubleshooting"] }] });
  it.each([
    ["missing section", "Intro.\n\n## Before you begin\n\nx\n\n## Connect\n\nx"],
    ["extra section", ok + "\n\n## Pricing\n\nx"],
    ["order", "Intro.\n\n## Connect\n\nx\n\n## Before you begin\n\nx\n\n## Verify\n\nx"],
  ])("flags %s", (_, body) => {
    expect(only("NL-X005", { "connectors/a.md": conn(ok), "connectors/b.md": conn(body) }, group())).toHaveLength(1);
  });
  it.each([
    ["same sections", ok],
    ["an optional section", ok + "\n\n## Troubleshooting\n\nx"],
    ['an "Optional:" section', ok + "\n\n## Optional: Use a proxy\n\nx"],
  ])("does not flag %s", (_, body) => {
    expect(only("NL-X005", { "connectors/a.md": conn(ok), "connectors/b.md": conn(body) }, group())).toEqual([]);
  });
  it("compares with an explicit section list", () => {
    const f = only("NL-X005", { "connectors/a.md": conn(ok) }, group(["Before you begin", "Connect", "Verify", "Next steps"]));
    expect(f[0].message).toContain('missing "Next steps"');
  });
});

describe("NL-X005-3 sibling pages", () => {
  const how = (body: string) => pg("T", body, "type: how-to\n");
  const shape = "Intro.\n\n## Do it\n\nx\n\n## Verify\n\nx\n\n## Next steps\n\nx";
  it("flags the odd one out", () => {
    const f = only("NL-X005-3", { "g/a.md": how(shape), "g/b.md": how(shape), "g/c.md": how("Intro.\n\n## Do it\n\nx") });
    expect(f.map((x) => x.file)).toEqual(["docs/g/c.md"]);
  });
  it.each([
    [{ "g/a.md": how(shape), "g/b.md": how("Intro.\n\n## Other\n\nx") }],
    [{ "g/a.md": how(shape), "g/b.md": how(shape), "g/c.md": how(shape) }],
    [{ "g/a.md": pg("T", shape), "g/b.md": pg("T", shape), "g/c.md": pg("T", "## Other") }],
  ])("does not flag %#", (files) => {
    expect(only("NL-X005-3", files)).toEqual([]);
  });
});

describe("NL-X008-2 term variants across pages", () => {
  const files = (forms: string[]) => Object.fromEntries(forms.map((f, i) => [`p${i}.md`, pg(`Page ${i}`, `Copy your ${f} now.`)]));
  it.each([
    [["API key", "API key", "api key", "api key"]],
    [["drop-down menu", "drop-down menu", "drop down menu", "drop down menu"]],
    [["web hook", "web hook", "webhook", "webhook"]],
  ])("flags %j", (forms) => {
    expect(only("NL-X008-2", files(forms)).length).toBeGreaterThan(0);
  });
  it.each([
    [["API key", "API key", "API key", "api key"]],
    [["setup guide", "setup guide", "set up guide", "set up guide"].map((f) => f.replace(" guide", ""))],
    [["API key", "API key", "`api key`", "`api key`"]],
  ])("does not flag %j", (forms) => {
    expect(only("NL-X008-2", files(forms))).toEqual([]);
  });
  it("ignores a capital at the start of a sentence", () => {
    const f = only("NL-X008-2", { "a.md": pg("A", "Webhook events arrive."), "b.md": pg("B", "Webhook events arrive."), "c.md": pg("C", "Each webhook events log."), "d.md": pg("D", "Each webhook events log.") });
    expect(f).toEqual([]);
  });
});

describe("NL-X006 repeated text", () => {
  const long = "Keys expire after ninety days and every member of the workspace who uses a key in a script must replace it before the date shown on the Keys page in Settings.";
  it.each([
    [{ "a.md": pg("A", long), "b.md": pg("B", long) }],
    [{ "a.md": pg("A", "1. Open it.\n2. Click Keys.\n3. Copy."), "b.md": pg("B", "1. Open it.\n2. Click Keys.\n3. Copy.") }],
    [{ "a.md": pg("A", long), "b.md": pg("B", long.toUpperCase()) }],
  ])("flags %#", (files) => {
    expect(only("NL-X006", files).length).toBe(2);
  });
  it.each([
    [{ "a.md": pg("A", "Short note."), "b.md": pg("B", "Short note.") }],
    [{ "a.md": pg("A", long), "b.md": pg("B", "Other text.") }],
    [{ "a.md": pg("A", "```\n" + long + "\n```"), "b.md": pg("B", "```\n" + long + "\n```") }],
  ])("does not flag %#", (files) => {
    expect(only("NL-X006", files)).toEqual([]);
  });
});

describe("NL-X008-2 at the start of a block", () => {
  it("does not invent a lowercase form", () => {
    const files = { "a.md": pg("A", "Neo MCP connects tools."), "b.md": pg("B", "Neo MCP connects tools."), "c.md": pg("C", "Use Neo MCP today."), "d.md": pg("D", "Use Neo MCP today.") };
    expect(lintFiles(files).filter((f) => f.rule === "NL-X008-2")).toEqual([]);
  });
});
