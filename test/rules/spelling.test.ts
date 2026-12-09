import { describe, expect, it } from "vitest";
import type { Config } from "../../src/config.js";
import { page, run } from "../helpers.js";

const lang = (language: Record<string, unknown>) => (c: Config) => (c.raw = { ...c.raw, language });
const M = (c: Config) => (c.profile = "M");

describe("NL-S001-7 spelling", () => {
  it.each([
    ["a typo", "You recieve an event."],
    ["an acronym in lowercase", "Call the api."],
    ["a plural acronym in lowercase", "List the urls."],
    ["a typo in a heading", "## Configure teh webhook"],
  ])("flags %s", (_, md) => {
    expect(run("NL-S001-7", page(md))).toHaveLength(1);
  });

  it.each([
    ["plain English", "You receive an event."],
    ["tech words", "Add a webhook endpoint to the sidebar config."],
    ["acronyms and names", "Call the API from GitHub with OAuth and JSON."],
    ["code, paths and domains", "Edit `recieve` in src/teh.ts on docs.example.com."],
    ["capitalized names", "Deploy it with Netlify or Vercel."],
    ["bold and quoted labels", 'Click **Recieve** or "Teh".'],
    ["plurals of known words", "Validate the schemas in all viewports."],
    ["a URL", "See https://example.com/recieve."],
    ["a hyphenated file name", "Publish llms-full.txt and recieve-me.md next to llms.txt."],
    ["work-tracking words", "Each subtask in the workstream comes up at standup; outdent it to move it up a level."],
  ])("does not flag %s", (_, md) => {
    expect(run("NL-S001-7", page(md))).toEqual([]);
  });

  it("names the fix", () => {
    expect(run("NL-S001-7", page("Call the api."))[0].message).toBe('Write "API", not "api".');
    expect(run("NL-S001-7", page("You recieve it."))[0].message).toContain('"receive"');
  });

  it("uses accept.txt", () => {
    const tweak = (c: Config) => {
      const real = c.lists.words.bind(c.lists);
      c.lists.words = (name: string) => (name === "vocab/accept.txt" ? ["flurbo"] : real(name));
    };
    expect(run("NL-S001-7", page("Open the flurbo panel."), { tweak })).toEqual([]);
  });

  it("leaves other-locale spellings to NL-S001-3", () => {
    expect(run("NL-S001-7", page("Pick a colour."))).toEqual([]);
  });

  it("checks against en-GB when set", () => {
    expect(run("NL-S001-7", page("Pick a colour and recieve it."), { tweak: lang({ spelling: "en-GB" }) })).toHaveLength(1);
  });

  it("reports a page that is not in English once", () => {
    const german = Array(8).fill("Diese Seite erklärt, wie Sie die Einstellungen für Ihr Projekt ändern können.").join(" ");
    const findings = run("NL-S001-7", page(german));
    expect(findings).toHaveLength(1);
    expect(findings[0].message).toMatch(/^Spelling not checked/);
  });
});

describe("NL-S001-5 no contractions", () => {
  const off = lang({ contractions: "off" });
  it.each(["Don't share your key.", "It's ready.", "You'll see a dialog."])("flags %s when off", (text) => {
    expect(run("NL-S001-5", page(text), { tweak: off })).toHaveLength(1);
  });
  it.each(["Do not share your key.", "`don't`", 'The button says "Don\'t save".'])("does not flag %s when off", (text) => {
    expect(run("NL-S001-5", page(text), { tweak: off })).toEqual([]);
  });
  it("does nothing when contractions are on", () => {
    expect(run("NL-S001-5", page("Don't share it."))).toEqual([]);
  });
});

describe("NL-S001-6 contraction style", () => {
  it.each(["You do not need it.", "It is ready.", "They are signed."])("profile M flags %s", (text) => {
    expect(run("NL-S001-6", page(text), { tweak: M })).toHaveLength(1);
  });
  it.each(["You don't need it.", "Run `do not`.", "Click **Do not disturb**."])("profile M does not flag %s", (text) => {
    expect(run("NL-S001-6", page(text), { tweak: M })).toEqual([]);
  });
  it("profile G flags only mixing on one page", () => {
    expect(run("NL-S001-6", page("You do not need it."))).toEqual([]);
    expect(run("NL-S001-6", page("Don't share it. You do not need it."))).toHaveLength(1);
  });
  it("skips reference pages and contractions: off", () => {
    expect(run("NL-S001-6", page("It is ready.", "title: x\ntype: reference"), { tweak: M })).toEqual([]);
    expect(run("NL-S001-6", page("It is ready."), { tweak: (c) => (M(c), lang({ contractions: "off" })(c)) })).toEqual([]);
  });
});
