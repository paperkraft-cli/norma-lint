import { describe, expect, it } from "vitest";
import { page, run } from "../helpers.js";

const fence = (lang: string, body: string) => "```" + lang + "\n" + body + "\n```";

describe("NL-T003 heading markup", () => {
  it.each([
    ["bold", "## **Feature overview**"],
    ["inline code", "## Set `timeout`"],
    ["link", "## The [API](/api) key"],
    ["image", "## Logo ![logo](logo.png)"],
  ])("flags %s", (_, md) => {
    expect(run("NL-T003", page(md))).toHaveLength(1);
  });

  it.each([
    ["plain heading", "## Create a sprint"],
    ["emphasis is not bold", "## Create a *new* sprint"],
    ["heading text inside a code block", fence("md", "## **Bold**")],
  ])("does not flag %s", (_, md) => {
    expect(run("NL-T003", page(md))).toEqual([]);
  });

  it("allows a heading that is only a name in code font", () => {
    expect(run("NL-T003", page("## `max.retries`"))).toEqual([]);
  });

  it("reports the position of the markup", () => {
    const [f] = run("NL-T003", page("## The [API](/api) key"));
    expect([f.line, f.column]).toEqual([5, 8]);
  });
});

describe("NL-C001 code language", () => {
  it.each([
    ["backtick fence", "Install:\n\n```\nnpm i\n```"],
    ["tilde fence", "Install:\n\n~~~\nnpm i\n~~~"],
    ["fence in a list", "1. Install:\n\n   ```\n   npm i\n   ```"],
    ["fence in a blockquote", "> Install:\n>\n> ```\n> npm i\n> ```"],
  ])("flags %s", (_, md) => {
    expect(run("NL-C001", page(md))).toHaveLength(1);
  });

  it.each([
    ["tagged fence", "Install:\n\n" + fence("sh", "npm i")],
    ["text tag", "Output:\n\n" + fence("text", "done")],
    ["indented code block", "Install:\n\n    npm i"],
  ])("does not flag %s", (_, md) => {
    expect(run("NL-C001", page(md))).toEqual([]);
  });

  it("reports the fence line", () => {
    const [f] = run("NL-C001", page("Install:\n\n```\nnpm i\n```"));
    expect([f.line, f.column, f.severity]).toEqual([7, 1, "error"]);
  });
});

describe("NL-C001-2 shell prompts", () => {
  it.each([
    ["$ prompt", fence("sh", "$ npm install acme")],
    ["% prompt", fence("zsh", "% brew install acme")],
    ["PowerShell prompt", fence("powershell", "PS> Install-Module Acme")],
    ["root prompt in console", fence("console", "# apt install acme")],
  ])("flags %s", (_, code) => {
    expect(run("NL-C001-2", page("Install it:\n\n" + code))).toHaveLength(1);
  });

  it.each([
    ["comment in bash", fence("bash", "# install the CLI\nnpm install acme")],
    ["prompt in a text block", fence("text", "$ npm install acme")],
    ["dollar inside a here-document", fence("sh", "cat <<EOF\n$ not a prompt\nEOF")],
    ["variable at line start", fence("sh", "$HOME/bin/acme")],
  ])("does not flag %s", (_, code) => {
    expect(run("NL-C001-2", page("Install it:\n\n" + code))).toEqual([]);
  });

  it("points at the prompt line", () => {
    const [f] = run("NL-C001-2", page("Install it:\n\n" + fence("sh", "npm ci\n$ npm test")));
    expect(f.line).toBe(9);
    expect(f.message).toContain('"$"');
  });
});

describe("NL-C002 code lead-in", () => {
  it.each([
    ["after a heading", "## Install\n\n" + fence("sh", "npm i")],
    ["at the start of the page", fence("sh", "npm i")],
    ["after another command", "Install:\n\n" + fence("sh", "npm i") + "\n\n" + fence("sh", "npm test")],
    ["after a rule", "Text.\n\n---\n\n" + fence("sh", "npm i")],
  ])("flags a block %s", (_, md) => {
    expect(run("NL-C002", page(md))).toHaveLength(1);
  });

  it.each([
    ["after a paragraph", "Install the SDK:\n\n" + fence("sh", "npm i")],
    ["output after its command", "Run the tests:\n\n" + fence("sh", "npm test") + "\n\n" + fence("text", "ok")],
    ["inside a list step", "1. Install the SDK:\n\n   " + fence("sh", "npm i").replace(/\n/g, "\n   ")],
    ["after a paragraph and a switch comment", "Install:\n\n<!-- norma off NL-W003 -->\n\n" + fence("sh", "npm i")],
  ])("does not flag a block %s", (_, md) => {
    expect(run("NL-C002", page(md))).toEqual([]);
  });

  it("does not flag code inside an MDX component", () => {
    const md = page("Install the SDK:\n\n<Tabs>\n\n" + fence("sh", "npm i") + "\n\n</Tabs>");
    expect(run("NL-C002", md, { file: "page.mdx" })).toEqual([]);
  });
});

describe("NL-C002-2 run the following", () => {
  it.each(["Run the following command:", "Run this command:", "Run the following commands to install:"])(
    "flags %s in profile G",
    (lead) => {
      expect(run("NL-C002-2", page(lead + "\n\n" + fence("sh", "npm i")))).toHaveLength(1);
    },
  );

  it.each([
    ["a lead-in that says what it does", "List the buckets in the project:"],
    ["the phrase mid-sentence", "To check, run the following command:"],
    ["the phrase with no code block after it", "Run the following command later."],
  ])("does not flag %s", (_, lead) => {
    const md = lead.endsWith(":") ? lead + "\n\n" + fence("sh", "npm i") : lead;
    expect(run("NL-C002-2", page(md))).toEqual([]);
  });

  it("is off in profile M", () => {
    const md = page("Run the following command:\n\n" + fence("sh", "npm i"));
    expect(run("NL-C002-2", md, { tweak: (c) => (c.profile = "M") })).toEqual([]);
  });
});

describe("NL-D003 heading levels", () => {
  it.each([
    ["two h1s", "# One\n\n# Two"],
    ["h2 to h4", "## Add\n\n#### Secret"],
    ["title then h3", "### Details"],
  ])("flags %s", (_, md) => {
    expect(run("NL-D003", page(md))).toHaveLength(1);
  });

  it("flags a body h1 under a Mintlify frontmatter title", () => {
    expect(run("NL-D003", page("# Webhooks"), { tweak: (c) => (c.platform = "mintlify") })).toHaveLength(1);
  });

  it.each([
    ["one h1 and h2", "# One\n\n## Two\n\n### Three"],
    ["going back up", "## A\n\n### B\n\n## C"],
    ["heading markers in code", "## A\n\n" + fence("md", "#### Not a heading")],
  ])("does not flag %s", (_, md) => {
    expect(run("NL-D003", page(md))).toEqual([]);
  });

  it("does not count a body h1 with a frontmatter title on other platforms", () => {
    expect(run("NL-D003", page("# Webhooks\n\n## Add"))).toEqual([]);
  });

  it("does not flag the first heading on a page with no title", () => {
    expect(run("NL-D003", "### Start here\n")).toEqual([]);
  });

  it("reports once and names both checks", () => {
    const [f] = run("NL-D003", page("## A\n\n#### B"));
    expect(f.also).toEqual(["NL-AC010"]);
  });
});

describe("NL-AC009 page title", () => {
  it.each([
    ["no frontmatter or h1", "## Rotate a key\n\nText."],
    ["empty frontmatter title", page("Text.", 'title: ""')],
    ["frontmatter without title", page("Text.", "description: A page.")],
  ])("flags %s", (_, md) => {
    expect(run("NL-AC009", md)).toHaveLength(1);
  });

  it.each([
    ["frontmatter title", page("Text.")],
    ["body h1", "# Rotate an API key\n\nText."],
    ["both", page("# Rotate an API key")],
  ])("does not flag %s", (_, md) => {
    expect(run("NL-AC009", md)).toEqual([]);
  });
});

describe("NL-AC011 image alt", () => {
  it.each([
    ["HTML img", '<img src="a.png" />', "page.md"],
    ["HTML img among others", '<p><img src="a.png" alt="A" /><img src="b.png"></p>', "page.md"],
    ["JSX img", 'Text.\n\n<img src="a.png" />', "page.mdx"],
  ])("flags %s", (_, md, file) => {
    expect(run("NL-AC011", page(md), { file })).toHaveLength(1);
  });

  it.each([
    ["alt text", '<img src="a.png" alt="Five keys" />', "page.md"],
    ["decorative alt", '<img src="a.png" alt="" />', "page.md"],
    ["JSX spread props", "Text.\n\n<img {...props} />", "page.mdx"],
    ["img in a code block", fence("html", '<img src="a.png">'), "page.md"],
  ])("does not flag %s", (_, md, file) => {
    expect(run("NL-AC011", page(md), { file })).toEqual([]);
  });

  it("points at the second img on a line", () => {
    const [f] = run("NL-AC011", page('<p><img src="a.png" alt="A" /><img src="b.png"></p>'));
    expect([f.line, f.column]).toEqual([5, 31]);
  });
});

describe("NL-AC013 table headers", () => {
  it.each([
    ["HTML table", "<table><tr><td>Plan</td></tr></table>", "page.md"],
    ["multi-line HTML table", "<table>\n<tr><td>Plan</td></tr>\n</table>", "page.md"],
    ["JSX table", "Text.\n\n<table><tbody><tr><td>Plan</td></tr></tbody></table>", "page.mdx"],
  ])("flags %s", (_, md, file) => {
    expect(run("NL-AC013", page(md), { file })).toHaveLength(1);
  });

  it.each([
    ["HTML table with th", "<table><tr><th>Plan</th></tr></table>", "page.md"],
    ["Markdown table", "| Plan |\n|---|\n| Free |", "page.md"],
    ["JSX table with th", "Text.\n\n<table><thead><tr><th>Plan</th></tr></thead></table>", "page.mdx"],
  ])("does not flag %s", (_, md, file) => {
    expect(run("NL-AC013", page(md), { file })).toEqual([]);
  });
});

describe("NL-AC015 video captions", () => {
  it.each([
    ["self-closing video", '<video src="demo.mp4" />', "page.md"],
    ["video with a subtitles track only", '<video src="d.mp4">\n<track kind="subtitles" src="d.vtt" />\n</video>', "page.md"],
    ["JSX video", 'Text.\n\n<video src="demo.mp4" />', "page.mdx"],
  ])("flags %s", (_, md, file) => {
    expect(run("NL-AC015", page(md), { file })).toHaveLength(1);
  });

  it.each([
    ["HTML captions", '<video src="d.mp4">\n<track kind="captions" src="d.vtt" />\n</video>', "page.md"],
    ["JSX captions", 'Text.\n\n<video src="d.mp4"><track kind="captions" src="d.vtt" /></video>', "page.mdx"],
    ["YouTube iframe", '<iframe src="https://www.youtube.com/embed/x"></iframe>', "page.md"],
  ])("does not flag %s", (_, md, file) => {
    expect(run("NL-AC015", page(md), { file })).toEqual([]);
  });
});

describe("fixes from a run on the Docusaurus docs", () => {
  it("allows a code-only heading with an MDX anchor or several names", () => {
    expect(run("NL-T003", page("### `content` {/* #content-1 */}"), { file: "page.mdx" })).toEqual([]);
    expect(run("NL-T003", page("#### `baseUrl`, `title`"))).toEqual([]);
    expect(run("NL-T003", page("## `id` {#custom-id}"))).toEqual([]);
  });
  it("still flags code mixed with words", () => {
    expect(run("NL-T003", page("## Set the `id` field"))).toHaveLength(1);
  });
  it("does not ask for a lead-in before mdx-code-block", () => {
    expect(run("NL-C002", page("## Tabs\n\n```mdx-code-block\n<Tabs>\n```"))).toEqual([]);
  });
});

describe("NL-I006-2 merge-conflict markers", () => {
  const conflict = "<<<<<<< HEAD\nKeys expire after 90 days.\n=======\nKeys expire after 30 days.\n>>>>>>> main";
  it.each([
    ["a conflict block", conflict],
    ["a marker with a branch name", "<<<<<<< feature/keys\nText."],
    ["a bare marker", "Intro.\n\n<<<<<<<\nText."],
  ])("flags %s", (_, md) => {
    expect(run("NL-I006-2", page(md)).length).toBeGreaterThan(0);
  });
  it.each([
    ["a conflict shown in a code block", "Git shows this:\n\n```text\n" + conflict + "\n```"],
    ["a setext heading underline", "Title\n======="],
    ["six angle brackets", "<<<<<< not a marker"],
  ])("does not flag %s", (_, md) => {
    expect(run("NL-I006-2", page(md))).toEqual([]);
  });
});

describe("fixes from the bad-site fixture", () => {
  it("flags a video written on one line in Markdown", () => {
    expect(run("NL-AC015", page('<video src="/demo.mp4"></video>'))).toHaveLength(1);
    expect(run("NL-AC015", page('Watch <video src="/demo.mp4" /> now.'))).toHaveLength(1);
  });
  it("accepts a one-line video with captions", () => {
    expect(run("NL-AC015", page('<video src="/d.mp4"><track kind="captions" src="/d.vtt"></video>'))).toEqual([]);
  });
});
