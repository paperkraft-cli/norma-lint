import { describe, expect, it } from "vitest";
import type { Config } from "../../src/config.js";
import { run } from "../helpers.js";

const DESC = "Receive an HTTP request from Acme each time an event happens in your workspace, with the event type, its data and a signature.";
const doc = (fm: Record<string, string>, body: string) =>
  `---\n${Object.entries({ title: "Test page", description: DESC, ...fm })
    .map(([k, v]) => `${k}: ${v}`)
    .join("\n")}\n---\n\n${body}\n`;
const M = (c: Config) => (c.profile = "M");

function cases(rule: string, bad: string[], good: string[], tweak?: (c: Config) => void, file?: string) {
  it.each(bad)(`${rule} flags: %s`, (md) => {
    expect(run(rule, md, { tweak, file }).length).toBeGreaterThan(0);
  });
  it.each(good)(`${rule} does not flag: %s`, (md) => {
    expect(run(rule, md, { tweak, file })).toEqual([]);
  });
}

const HOWTO = (body: string, fm: Record<string, string> = {}) => doc({ type: "how-to", ...fm }, body);
const goodHowTo = HOWTO("Keys expire after 90 days.\n\n## Before you begin\n\nYou need the owner role.\n\n## Rotate the key\n\n1. Open **Settings**.\n2. Click **Rotate**.\n\n## Verify\n\nThe old key stops working.\n\n## Next steps\n\nSee [Keys](/keys).");

describe("NL-PT002 page type", () => {
  cases("NL-PT002", [doc({}, "Text."), "# Title\n\nText.", doc({ type: '""' }, "Text.")], [doc({ type: "how-to" }, "Text."), doc({ type: "concept" }, "Text."), doc({ type: "Reference" }, "Text.")]);
});

describe("NL-T001 title form", () => {
  cases(
    "NL-T001",
    [doc({ title: "How to rotate a key" }, "Text."), doc({ title: "Overview", type: "concept" }, "Text."), doc({ title: "Introduction", type: "reference" }, "Text.")],
    [doc({ title: "Rotate a key" }, "Text."), doc({ title: "Webhooks overview", type: "overview" }, "Text."), doc({ title: "API keys", type: "concept" }, "## How it works\n\nText.")],
  );
});

describe("NL-T001-2 -ing titles", () => {
  cases(
    "NL-T001-2",
    [doc({ title: "Rotating API keys" }, "Text."), doc({ title: "Creating a webhook" }, "Text."), doc({ title: "Configuring SSO" }, "Text.")],
    [doc({ title: "Rotate API keys" }, "Text."), doc({ title: "Billing" }, "Text."), doc({ title: "Pricing and plans" }, "Text.")],
  );
});

describe("NL-T001-3 troubleshooting titles", () => {
  const T = (title: string) => doc({ type: "troubleshooting", title }, "Text.");
  cases("NL-T001-3", [T("Webhook problems"), T("Fixing webhooks"), T("Common errors")], [T("Troubleshoot webhooks"), T("ERR_401: Unauthorized"), doc({ title: "Webhook problems" }, "Text.")]);
});

describe("NL-T002 description", () => {
  cases(
    "NL-T002",
    ["---\ntitle: A\n---\n\nText.", '---\ntitle: A\ndescription: ""\n---\n\nText.', "# A\n\nText."],
    [doc({}, "Text."), doc({ description: "Short one." }, "Text."), doc({ description: DESC }, "## A")],
  );
  it("is an error", () => {
    expect(run("NL-T002", "---\ntitle: A\n---\n")[0].severity).toBe("error");
  });
});

describe("NL-T002-2 description length", () => {
  cases(
    "NL-T002-2",
    [doc({ description: "Webhooks." }, "Text."), doc({ description: "x".repeat(170) }, "Text."), doc({ description: "Receive `events` from [Acme](/a)." }, "Text.")],
    [doc({}, "Text."), "---\ntitle: A\n---\n", doc({ description: "y".repeat(150) }, "Text.")],
  );
});

describe("NL-T002-3 description openers", () => {
  const D = (d: string) => doc({ description: d }, "Text.");
  cases("NL-T002-3", [D("Learn how to receive events."), D("This page explains webhooks."), D("Discover what webhooks do.")], [D("Receive events from Acme."), D("Set up webhooks to learn about events."), D("Learnings from the beta.")]);
});

describe("NL-T002-4 product name", () => {
  const named = (c: Config) => (c.productName = "Acme");
  cases("NL-T002-4", [doc({ description: "Receive events." }, "x"), doc({ description: "Set up webhooks." }, "x"), doc({ description: "Rotate keys." }, "x")], [doc({}, "x"), doc({ description: "Use acme webhooks." }, "x"), doc({ description: "From Acme." }, "x")], named);
  it("is off without product_name", () => {
    expect(run("NL-T002-4", doc({ description: "Receive events." }, "x"))).toEqual([]);
  });
});

describe("NL-T003-2 numbered headings", () => {
  cases("NL-T003-2", [doc({}, "## 1. Install"), doc({}, "## Step 2 Configure"), doc({}, "### 3) Test")], [doc({}, "## Install"), doc({}, "## Stage 1: Data is in"), doc({}, "## Version 2 changes")]);
  it("is off with heading_numbers: on", () => {
    expect(run("NL-T003-2", doc({}, "## 1. Install"), { tweak: (c) => (c.raw = { ...c.raw, heading_numbers: "on" }) })).toEqual([]);
  });
});

describe("NL-T003-4 generic headings", () => {
  cases(
    "NL-T003-4",
    [doc({}, "## Introduction"), doc({}, "## Details"), doc({ title: "Webhooks overview" }, "## Overview"), doc({}, "### Notes")],
    [doc({}, "## Overview"), doc({}, "## How webhooks work"), doc({}, "## Feature details"), doc({}, "# Introduction")],
  );
});

describe("NL-T003-5 heading repeats title", () => {
  cases("NL-T003-5", [doc({ title: "Webhooks" }, "## Webhooks"), doc({ title: "Webhooks" }, "### webhooks"), doc({ title: "API keys" }, "## API Keys")], [doc({ title: "Webhooks" }, "# Webhooks"), doc({ title: "Webhooks" }, "## Add webhooks"), doc({ title: "Webhooks" }, "## Events")]);
});

describe("NL-T003-6 heading punctuation (M)", () => {
  cases("NL-T003-6", [doc({}, "## Before you begin:"), doc({}, "## Set up."), doc({}, "## Why use it?")], [doc({}, "## Before you begin"), doc({ type: "faq" }, "## Can I use it?"), doc({}, "## Use v2.0")], M);
  it("is off in profile G", () => {
    expect(run("NL-T003-6", doc({}, "## Before you begin:"))).toEqual([]);
  });
});

describe("NL-T004 part order", () => {
  cases(
    "NL-T004",
    [
      doc({}, "Intro.\n\n## Rotate the key\n\nText.\n\n## Before you begin\n\nText."),
      doc({}, "Intro.\n\n## Next steps\n\nText.\n\n## Rotate the key\n\nText."),
      doc({}, "## Rotate the key\n\nText.\n\n## Next steps\n\nText."),
    ],
    [goodHowTo, doc({}, "## Only one section\n\nText."), doc({ type: "overview" }, "## What you can do\n\nText.\n\n## Learn more\n\nText.")],
  );
  it("accepts an intro inside an MDX component", () => {
    expect(run("NL-T004", doc({}, "<Note>Keys expire.</Note>\n\n## A\n\nText.\n\n## Next steps\n\nText."), { file: "page.mdx" })).toEqual([]);
  });
});

describe("NL-P001 prerequisites first", () => {
  cases(
    "NL-P001",
    [
      HOWTO("Intro.\n\n## Rotate\n\n1. Open it.\n2. Rotate it.\n\n## Before you begin\n\nRole."),
      HOWTO("Intro.\n\n1. Open it.\n\n## Prerequisites\n\nRole."),
      doc({ type: "tutorial" }, "Intro.\n\n1. Open it.\n\n## Requirements\n\nRole."),
    ],
    [goodHowTo, HOWTO("Intro.\n\n## Rotate\n\n1. Open it."), doc({ type: "concept" }, "1. A fact.\n\n## Before you begin\n\nx")],
  );
});

describe("NL-P005 step count", () => {
  const steps = (n: number) => Array.from({ length: n }, (_, i) => `${i + 1}. Step ${i + 1}.`).join("\n");
  cases(
    "NL-P005",
    [HOWTO(steps(11)), doc({ type: "tutorial" }, steps(14)), doc({ type: "get-started" }, steps(12))],
    [HOWTO(steps(10)), doc({ type: "reference" }, steps(20)), HOWTO("1. A\n   1. a\n   2. b\n   3. c\n   4. d\n   5. e\n   6. f\n   7. g\n   8. h\n   9. i\n   10. j\n   11. k\n2. B")],
  );
});

describe("NL-P006 closing section", () => {
  cases(
    "NL-P006",
    [
      HOWTO("Intro.\n\n## Rotate\n\nText.\n\n## Troubleshooting\n\nText."),
      HOWTO("Intro.\n\n## Rotate\n\nText.\n\n## Next steps\n\nText."),
      doc({ type: "concept" }, "Intro.\n\n## How it works\n\nText."),
      doc({ type: "reference" }, "Intro.\n\n## Fields\n\nText."),
    ],
    [goodHowTo, doc({ type: "concept" }, "Intro.\n\n## How it works\n\nText.\n\n## Related\n\nx"), doc({ type: "reference" }, "## Fields\n\nx\n\n## See also\n\nx"), doc({ type: "troubleshooting" }, "## A\n\nx")],
  );
});

describe("NL-R002 steps on reference pages", () => {
  const list = "1. Open Settings.\n2. Click Keys.\n3. Create a key.";
  cases(
    "NL-R002",
    [doc({ type: "reference" }, list), doc({ type: "concept" }, list), doc({ type: "concept" }, "Intro.\n\n" + list)],
    [HOWTO(list), doc({ type: "reference" }, "1. Free plan: 5 keys.\n2. Pro plan: 50 keys.\n3. Enterprise: no limit."), doc({ type: "concept" }, "1. Open.\n2. Click.")],
  );
});

describe("NL-R002-2 advice on reference pages", () => {
  const R = (body: string) => doc({ type: "reference" }, body);
  cases(
    "NL-R002-2",
    [R("We recommend a timeout of 30 seconds."), R("You should set a timeout."), R("Avoid long timeouts.")],
    [R("Default: 30 seconds."), R("## Remarks\n\nWe recommend 30 seconds."), doc({ type: "how-to" }, "We recommend 30 seconds.")],
  );
});

describe("NL-A001 hidden answer", () => {
  const steps = "1. Open Settings.\n2. Create a key.";
  cases(
    "NL-A001",
    [doc({}, `<Accordion>\n\n${steps}\n\n</Accordion>`), doc({}, `<Tabs>\n\n| A |\n|---|\n| 1 |\n\n</Tabs>`), doc({}, `<details>\n\n${steps}\n\n</details>`)],
    [doc({}, steps), doc({}, `${steps}\n\n<Accordion>\n\n1. Optional.\n\n</Accordion>`), doc({}, "<Card>\n\n1. Open.\n\n</Card>")],
    undefined,
    "page.mdx",
  );
});

describe("NL-D012 token budget", () => {
  const big = "word ".repeat(17000);
  cases("NL-D012", [doc({ type: "get-started" }, big.repeat(1)), doc({ type: "concept" }, big.repeat(2)), doc({ type: "reference" }, big.repeat(2))], [doc({ type: "how-to" }, big.repeat(3)), doc({ type: "concept" }, "Short."), doc({}, big)]);
});
