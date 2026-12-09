# Norma Lint

Norma Lint checks documentation against [Norma](#about-norma), a standard for product documentation. It reads Markdown and MDX files and reports what breaks the standard, with the line, the column and the Norma section behind each finding.

Linting runs offline. It uses no AI and sends nothing over the network, so the same files always give the same result.

## Install

Install Norma Lint in your docs project:

```bash
npm i -D @paperkraft-cli/norma-lint
```

Norma Lint needs Node 20 or later and works on macOS, Windows and Linux.

To try it without installing, run it with npx:

```bash
npx @paperkraft-cli/norma-lint lint docs/
```

## Use

Create the config, then check your pages:

```bash
npx norma-lint init        # writes .norma/ with Norma's defaults
npx norma-lint lint        # checks the files set in .norma/norma.yaml
npx norma-lint lint docs/  # or the files and folders you name
npx norma-lint rules       # lists every rule and whether it is on
npx norma-lint explain NL-C001
```

Each finding gives the line, the column, the rule and the Norma section:

```text
docs/guides/rotate-keys.md
  7:1   warning  Avoid "Please": delete it.                                     NL-W004 (7)
  9:1   error    Code block has no language. Add one after the opening fence.   NL-C001 (5.8)
  13:5  warning  Link text "here" does not say where it goes.                   NL-W006, NL-AC012 (5.12)

✖ 1 error · 2 warnings · 0 suggestions in 1 file (0.1 s)
  Profile G · Norma 1.7 · Run "norma-lint explain NL-W004" for details
```

`norma` works as a short alias for `norma-lint`.

| Option | What it does |
|---|---|
| `-f, --format line` | One finding per line as `file:line:column`, which terminals and editors turn into links |
| `-f, --format json` | Machine-readable output |
| `-f, --format github` | Annotations on a pull request's changed lines, in GitHub Actions |
| `--min-level <level>` | Lowest level to show: `error`, `warning` or `suggestion`. Default: `warning` |
| `--max-warnings <n>` | Fail when there are more warnings than this |
| `-c, --config <dir>` | Use a `.norma` folder somewhere else |

Exit codes: `0` no errors, `1` errors or too many warnings, `2` a bad config or path.

## What it checks

Run `norma-lint rules` for the full list.

| Area | Examples |
|---|---|
| Prose | Spelling, banned and caution words, preferred terms, UI verbs per style profile, passive voice, title-case headings, contractions, praise and exclamation marks, sentence length, link text, dashes, dates that read differently by country, US or UK spelling, "see below" |
| Page structure | Page type declared, title and description, generic and numbered headings, sections in template order, prerequisites before steps, a closing Next steps or Related section, no steps on reference pages |
| Cross-page | Duplicate titles and descriptions, broken internal links, pages nothing links to, parallel pages with the same sections, one spelling per term across the site, repeated paragraphs |
| llms.txt and llms-full.txt | Format, entries that point to no page, pages missing or without a description, llms-full.txt holding every page in full and in order, nothing cut off, no leftover MDX, closed code fences |
| Markdown | One h1 and no skipped levels, code blocks declare a language, no prompts in copyable commands, code blocks have a lead-in, images have alt text, HTML tables have headers, videos have captions |

Code blocks, inline code, URLs, HTML and MDX components are never checked as prose. Spelling runs offline against an English dictionary (en-US or en-GB); add product names and terms to `vocab/accept.txt`. Bold and quoted text is treated as a UI label or a message and left alone.

Sites that do not declare page types can turn off NL-PT002 in `norma.yaml`.

See [ROADMAP.md](ROADMAP.md).

## Configuration

`norma-lint init` writes a `.norma/` folder. Everything in it is yours to edit.

```text
.norma/
  norma.yaml          style profile, files to check, areas and rules on or off
  vocab/accept.txt    words that are always correct, such as product names
  vocab/reject.txt    words that are always wrong, with an optional reason
  vocab/terms.yaml    preferred term and the variants it replaces
  lists/              the word lists the rules use
  templates/          page-type templates
  ignore.txt          files and folders to skip
```

The main settings live in `norma.yaml`:

```yaml
# .norma/norma.yaml
style_profile: G            # G (Google-based) or M (Microsoft-based)
include: ["docs/**/*.{md,mdx}"]
min_level: warning
areas:
  prose: on
  markdown: on
rules:
  NL-S001-4: off            # turn a rule off
  NL-C002: suggestion       # or change its level
  NL-W005: { max_words: 30 } # or set its options
```

Add words to reject, with an optional reason:

```text
# .norma/vocab/reject.txt
synergy # say what it does
```

List the term you prefer and the variants it replaces:

```yaml
# .norma/vocab/terms.yaml
preferred:
  sign in: ["log in"]
  API key: ["api key", "API-key"]
```

To skip part of a page, wrap it in comments:

```markdown
<!-- norma off NL-W003 -->
Users log in through the legacy portal.
<!-- norma on NL-W003 -->

<!-- norma off-next-line -->
This line is not checked.
```

In MDX, use `{/* norma off NL-W003 */}`.

## Run it on pull requests

Add a workflow to the docs repository. `--format github` shows each finding on the changed lines of the pull request:

```yaml
name: Docs lint
on: pull_request
jobs:
  norma-lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - run: npx -y @paperkraft-cli/norma-lint@latest lint --format github
```

The check fails when there are errors. Add `--max-warnings 0` to fail on warnings as well.

## Upgrade

After you install a newer version, refresh the word lists and templates in `.norma/`:

```bash
npx norma-lint init --update
```

It replaces only the files you have not edited, and never touches `norma.yaml`, `vocab/` or `ignore.txt`. It lists any file it kept.

## How it differs from Vale

[Vale](https://vale.sh) checks prose one file at a time, against a style you install. Norma Lint ships with Norma's rules. `norma-lint init` gives a working setup without a style package, and each finding names the Norma section behind it.

Later releases check the docs set as a whole. They check whether each page has the shape its type needs, and whether pages agree with each other and with llms.txt.

Teams can run both.

## About Norma

Norma is a documentation standard. It sets out what type each page is, how it is shaped and how it is written. It has two style profiles:

- G, based on the Google developer documentation style guide.
- M, based on the Microsoft Writing Style Guide.

Norma Lint checks the parts of Norma that can be checked from files.

## License

MIT. See [LICENSE](LICENSE) and [NOTICE](NOTICE).
