# Norma Lint

Norma Lint checks documentation against [Norma, the Paperkraft Docs Standard](#about-norma). It reads Markdown and MDX files and reports problems in five areas:

| Area | Examples |
|---|---|
| Prose | Banned words, preferred terms, UI verbs per style profile, sentence length, US or UK spelling |
| Markdown | One h1, no skipped heading levels, code blocks declare a language, images have alt text |
| Page structure | The page declares its type and follows that type's template: required sections, section order, prerequisites before steps |
| Cross-page consistency | One spelling per term across the site, duplicate titles and descriptions, parallel pages with the same sections, orphan pages |
| llms.txt and llms-full.txt | Every entry points to a page, every page is listed, llms-full.txt holds each page in full with nothing cut off |

Linting runs offline. It uses no AI and sends nothing over the network, so the same files always give the same result.

> **Status:** in development. The rule specification is in `spec/`. The first release, v0.1, is being built. See [ROADMAP.md](ROADMAP.md).

## How it differs from Vale

[Vale](https://vale.sh) checks prose one file at a time, against a style you install. Norma Lint also checks prose, but its main job is the docs set as a whole: whether each page has the shape its type needs, and whether pages agree with each other and with llms.txt. It ships with Norma's rules, so `norma-lint init` gives a working setup without installing a style package.

Teams can run both.

## Usage

```bash
npm i -D @paperkraft-cli/norma-lint
npx norma-lint init        # writes the .norma/ folder with Norma's defaults
npx norma-lint lint docs/  # checks every page under docs/
```

Every finding names its rule, the Norma check it comes from, and how to fix it:

```text
docs/guides/rotate-keys.md
  12:1  error    Code block has no language                    NL-C001
  18:4  warning  "log in": use "sign in"                       NL-W003

Across the site
  warning  "API key" is written 3 ways in 14 pages             NL-X008-2
  error    llms.txt lists 2 pages that do not exist            NL-LLM002
```

## Configuration

Everything a team can change lives in a `.norma/` folder in the repository:

```text
.norma/
  norma.yaml          style profile, paths, areas and rules on or off
  vocab/accept.txt    words that are always correct
  vocab/reject.txt    words that are always wrong
  vocab/terms.yaml    preferred term and the variants it replaces
  lists/              word lists the rules use, all editable
  templates/          page-type templates, if yours differ from Norma's
  rules/custom/       your own rules; upgrades never overwrite them
  ignore.txt          files and folders to skip
```

The defaults are in [`presets/.norma/`](presets/.norma/).

## About Norma

Norma is a documentation standard by [Paperkraft](https://github.com/paperkraft-cli). It sets out what type each page is, how it is shaped and how it is written, with two style profiles: G, based on the Google developer documentation style guide, and M, based on the Microsoft Writing Style Guide. Norma Lint checks the parts of Norma that can be checked from files.

## Licence

MIT. See [LICENSE](LICENSE) and [NOTICE](NOTICE).
