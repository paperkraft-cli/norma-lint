import { describe, expect, it } from "vitest";
import type { Config } from "../../src/config.js";
import { page, run } from "../helpers.js";

const M = (c: Config) => (c.profile = "M");
const flags = (rule: string, text: string, tweak?: (c: Config) => void) => run(rule, page(text), { tweak });

function cases(rule: string, bad: string[], good: string[], tweak?: (c: Config) => void) {
  it.each(bad)(`${rule} flags: %s`, (text) => {
    expect(flags(rule, text, tweak).length).toBeGreaterThan(0);
  });
  it.each(good)(`${rule} does not flag: %s`, (text) => {
    expect(flags(rule, text, tweak)).toEqual([]);
  });
}

describe("NL-W001 voice", () => {
  cases(
    "NL-W001",
    ["The API will return a 201.", "In this article we cover caching.", "The user should then turn on the toggle.", "Let's create a key.", "Open our dashboard."],
    ["The API returns a 201.", "We recommend rotating keys.", "Run `will build`.", 'The error reads "we failed".', "You can create a key."],
  );
});

describe("NL-W002 UI verbs", () => {
  cases(
    "NL-W002",
    ["Click on the Share button.", "Navigate to Settings.", "Select the box, then uncheck it.", "Check the Notify checkbox."],
    ["Click **Share**.", "Go to **Settings**.", "Check that the server is running.", "The `navigate to` helper is deprecated."],
  );
  cases(
    "NL-W002",
    ["Click **Share**.", "Tap **Save**.", "Press the Save button.", "Type in your name."],
    ["Select **Share**.", "Press Enter.", "Press **Ctrl** and S.", "Right-click the file."],
    M,
  );
  it("allows click with the mouse in profile M", () => {
    expect(flags("NL-W002", "Click the item with the mouse.", M)).toEqual([]);
  });
});

describe("NL-W003 terms", () => {
  const withTerms = (c: Config) => {
    const real = c.lists.yaml.bind(c.lists);
    c.lists.yaml = (<T,>(name: string) =>
      name === "vocab/terms.yaml" ? ({ preferred: { "sign in": ["log in", "login (verb)"], "API key": ["api key", "API-key"] } } as T) : real<T>(name)) as typeof c.lists.yaml;
  };
  cases(
    "NL-W003",
    ["Log in with SSO.", "Copy your api key.", "Each API-key expires.", "## Log in"],
    ["Sign in with SSO.", "Copy your API key.", "Run `log in` from the CLI.", 'The button says "Log in".', "The login page loads."],
    withTerms,
  );
  it("names the preferred term", () => {
    expect(flags("NL-W003", "Log in now.", withTerms)[0].message).toBe('Use "sign in", not "Log in".');
  });
});

describe("NL-W004 banned words", () => {
  cases(
    "NL-W004",
    ["Please restart the server.", "Simply add a key.", "Use a whitelist.", "Retry in order to connect."],
    ["Adjust the limit.", "Restart the server.", "Set `simply: true`.", 'Click **Please wait**.', 'The error says "please retry".'],
  );
  cases("NL-W004", ["You can utilize lists.", "It is very fast."], ["Leverage your team.", "Use lists."], M);
  it("reads vocab/reject.txt with a reason", () => {
    const tweak = (c: Config) => {
      const real = c.lists.words.bind(c.lists);
      c.lists.words = (name: string) => (name === "vocab/reject.txt" ? ["synergy # say what it does"] : real(name));
    };
    expect(flags("NL-W004", "Teams get synergy.", tweak)[0].message).toBe('Avoid "synergy": say what it does.');
  });
});

describe("NL-W004-2 caution words", () => {
  cases(
    "NL-W004-2",
    ["The new editor is in beta.", "You should rotate keys.", "Once saved, the key works.", "This may take a minute."],
    ["Rotate keys every 90 days.", "The editor is in beta.", "The key will expire.", "Click **New project**."],
  );
  cases("NL-W004-2", ["There are three plans.", "Since version 2, keys expire."], ["Three plans exist.", "Keys expire after version 2."], M);
  it('flags "there are" only at the start of a sentence in profile M', () => {
    expect(flags("NL-W004-2", "Plans differ, and there are limits.", M)).toEqual([]);
  });
});

describe("NL-W004-3 tone", () => {
  cases(
    "NL-W004-3",
    ["Guests are super useful!", "Keys are powerful.", "Done 🎉", "A seamless setup."],
    ["Guests can comment.", "Check that `a != b`.", "![Diagram](d.png)", 'Click **Done 🎉**.'],
  );
});

describe("NL-W005 sentence length", () => {
  const long =
    "Customize the color of your organization's labels so that everyone on the team can see at a glance which project each task belongs to and when it is due.";
  cases(
    "NL-W005",
    [long, `Short one. ${long}`, `- ${long}`],
    ["Set a label color for each project.", `| ${long} |\n|---|\n| x |`, `## ${long}`, "Use e.g. a short name. Then save it."],
  );
  it("counts words and reports the position", () => {
    const [f] = flags("NL-W005", `Short one. ${long}`);
    expect(f.message).toContain("29 words");
    expect(f.column).toBe(12);
  });
  it("reports a long page median", () => {
    const s = "This sentence has exactly thirteen words in it so the median runs long.";
    const md = Array(6).fill(s).join(" ");
    expect(flags("NL-W005", md).some((f) => f.message.startsWith("Median"))).toBe(true);
  });
});

describe("NL-W006 link text", () => {
  cases(
    "NL-W006",
    ["See [here](/api).", "[Click here](/billing) for plans.", "[Read more](/x).", "Go to https://example.com/docs now."],
    ["See [API reference](/api).", "See [the rate limits page](/limits).", "Email [support@example.com](mailto:support@example.com).", "Run `curl https://example.com`."],
  );
  it("does not flag a file name used as link text", () => {
    expect(flags("NL-W006", "See [ROADMAP.md](ROADMAP.md) and [LICENSE](LICENSE).")).toEqual([]);
  });
  it("reports once and names AC12", () => {
    expect(flags("NL-W006", "See [here](/api).")[0].also).toEqual(["NL-AC012"]);
  });
});

describe("NL-W007 pronoun opener", () => {
  cases(
    "NL-W007",
    ["## Stages\n\nIt lets you track work.", "## Stages\n\nThis is a step.", "## Stages\n\nThey move tasks along.", "## Stages\n\nThese are steps."],
    ["## Stages\n\nA stage is a step.", "## Stages\n\nThis command lists stages.", "## Stages\n\nThese settings apply.", "## Stages\n\nSee the list.\n\nIt works."],
  );
  it("does not use That or Here", () => {
    expect(flags("NL-W007", "## A\n\nThat is all.")).toEqual([]);
  });
});

describe("NL-S001 dashes", () => {
  cases(
    "NL-S001",
    ["Labels — changes apply today.", "Labels – changes apply.", "**Note**—read this.", "Four tabs - Home and Chat."],
    ["Labels. Changes apply today.", "Pages 1–5 load.", "A well-known key.", "Run `a — b`.", "- A list item", "Set x-y to 3."],
  );
  it("is off when the profile allows dashes", () => {
    expect(flags("NL-S001", "A — B.", (c) => (c.raw = { ...c.raw, language: { dashes: "on" } }))).toEqual([]);
  });
});

describe("NL-S001-2 numeric dates", () => {
  cases(
    "NL-S001-2",
    ["Changes apply on 12/08/2026.", "Due 08-12-2026.", "Due 12/8/26.", "Due 12.08.2026."],
    ["Due 2026-12-08.", "Upgrade to 1.12.26.", "Due 8 December 2026.", "Ratio 3/4 holds.", "Run `date 12/08/2026`."],
  );
});

describe("NL-S001-3 spelling locale", () => {
  cases(
    "NL-S001-3",
    ["Invite your organisation.", "Pick a colour.", "Customise the page.", "The organisations list loads."],
    ["Invite your organization.", "Pick a color.", "Click **Colour**.", "Set `colour: red`."],
  );
  cases("NL-S001-3", ["Pick a color.", "Organize work."], ["Pick a colour.", "Buy a license."], (c) => (c.raw = { ...c.raw, language: { spelling: "en-GB" } }));
});

describe("NL-S001-3 reports each word once", () => {
  it("does not report organization twice", () => {
    expect(run("NL-S001-3", page("Invite your organization."), { tweak: (c) => (c.raw = { ...c.raw, language: { spelling: "en-GB" } }) })).toHaveLength(1);
  });
  it("skips all-caps words", () => {
    expect(run("NL-S001-3", page("Status: AUTHORIZED."), { tweak: (c) => (c.raw = { ...c.raw, language: { spelling: "en-GB" } }) })).toEqual([]);
  });
});

describe("NL-S001-4 small numbers", () => {
  cases(
    "NL-S001-4",
    ["You can add 3 owners.", "Invite 2 guests.", "Pick 1 option per row."],
    ["Uploads up to 5 MB.", "See step 3.", "Wait 3 seconds.", "Add 3 to 12 owners.", "1. Enter 3 in the field."],
  );
});

describe("NL-A002 positional", () => {
  cases(
    "NL-A002",
    ["As mentioned above, it works.", "See the table below.", "See below.", "Read the earlier section."],
    ["See [Limits](#limits).", "Temperatures below zero.", "Use version 2 or later.", "`see below`"],
  );
});

describe("NL-A002-2 above and below", () => {
  cases(
    "NL-A002-2",
    ["The settings above apply.", "Fill in the form below.", "Pick one of the options above."],
    ["Keep it below 10 MB.", "Usage above 90% alerts.", "See the table below.", "Temperatures below zero."],
  );
});

describe("NL-D009-2 value in image", () => {
  cases(
    "NL-D009-2",
    ["See the screenshot for limits.", "The values are as shown.", "Limits are shown in the image."],
    ["A workspace has five keys.", "Show the image.", "`as shown`"],
  );
});

describe("prose masking", () => {
  it("never reads code blocks, inline code, URLs or HTML", () => {
    const md = page("```sh\nplease just simply\n```\n\nRun `please`.\n\n<div>please</div>\n\n[API](https://x.com/please)");
    expect(run("NL-W004", md)).toEqual([]);
  });

  it("reports the exact column inside formatted text", () => {
    const [f] = run("NL-W004", page("Use **bold** and `code`, then simply go."));
    expect([f.line, f.column]).toEqual([5, 31]);
  });

  it("reports the right column on a wrapped list line", () => {
    const [f] = run("NL-W004", page("- First line\n  and simply the second."));
    expect([f.line, f.column]).toEqual([6, 7]);
  });

  it("skips accept.txt entries", () => {
    const tweak = (c: Config) => {
      const real = c.lists.words.bind(c.lists);
      c.lists.words = (name: string) => (name === "vocab/accept.txt" ? ["Just Eat"] : real(name));
    };
    expect(run("NL-W004", page("Order from Just Eat."), { tweak })).toEqual([]);
  });
});

describe("fixes from a run on the Docusaurus docs", () => {
  it("does not treat a non-UI hit as a UI verb", () => {
    expect(run("NL-W002", page("You pay once you hit those limits."))).toEqual([]);
    expect(run("NL-W002", page("Hit **Save**."))).toHaveLength(1);
  });
  it('does not flag "to navigate to"', () => {
    expect(run("NL-W002", page("The link to navigate to on click."))).toEqual([]);
  });
  it("does not flag a URL shown in code font as link text", () => {
    expect(run("NL-W006", page("Open [`http://localhost:3000`](http://localhost:3000)."))).toEqual([]);
  });
  it("words advice with two options", () => {
    expect(run("NL-W004", page("Just add it."))[0].message).toBe('Avoid "Just": delete it, or use "only".');
  });
});

describe("NL-W001-2 passive voice", () => {
  cases(
    "NL-W001-2",
    ["The key is rotated by the owner.", "Events are signed with your secret.", "The file was not found.", "Keys are automatically deleted."],
    ["The owner rotates the key.", "A key is required.", "The feature is enabled.", "Run `is deleted`.", "This is red."],
  );
});

describe("NL-T003-3 heading case", () => {
  cases(
    "NL-T003-3",
    ["## Set Up Your Account", "## Rotate API Keys", "### Add A Webhook"],
    ["## Set up your account", "## Connect to Snowflake", "## Rotate API keys", "## Use GitHub with iOS", "## Step 2: Add A key".replace("A key", "a key")],
  );
  it("checks the frontmatter title", () => {
    const [f] = run("NL-T003-3", page("Text.", "title: Rotate API Keys"));
    expect(f.line).toBe(2);
  });
  it("treats names in accept.txt as names", () => {
    const tweak = (c: Config) => {
      const real = c.lists.words.bind(c.lists);
      c.lists.words = (name: string) => (name === "vocab/accept.txt" ? ["Acme", "Cloud"] : real(name));
    };
    expect(run("NL-T003-3", page("## Use Acme Cloud"), { tweak })).toEqual([]);
  });
});

describe("NL-W004-4 AI tells", () => {
  cases(
    "NL-W004-4",
    ["It's important to note that keys expire.", "Let's delve into webhooks.", "In today's fast-paced world, docs matter.", "This is a testament to the team."],
    ["Keys expire after 90 days.", "Dive bars are closed.", 'The button says "Deep dive".', "Run `delve` to debug Go."],
  );
});

describe("NL-S001-8 repeated words", () => {
  cases(
    "NL-S001-8",
    ["Copy the the key.", "Open Settings and and click Save.", "Copy the\nthe key.", "The The key."],
    ["Copy the key.", "He said that that was fine.", "Version 2 2 is out.", "Run `echo the the`."],
  );
});
