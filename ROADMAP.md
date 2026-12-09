# Norma Lint roadmap

Built in phases. v0.1 sets up the repository, the engine, Markdown and MDX parsing, output formats and the first set of checks. Everything below is saved for later releases.

## v0.1 (now)

- Repository, licence (MIT), package `norma-lint`, command `norma`.
- Commands: `norma lint`, `norma init`, `norma rules`, `norma explain`.
- Formats: Markdown (`.md`) and MDX (`.mdx`), with frontmatter and GitHub tables.
- Output: terminal, `--format json`, `--format norma-score`.
- `.norma/` folder: `norma.yaml`, vocab (accept, reject, terms), lists, templates, ignore.txt, area and rule switches, inline `norma off` / `norma on` / `norma off-next-line`.
- First checks: the definite rules in prose, Markdown, structure, cross-page and llms (see `norma rules`).

## Later: rules

- Heuristic rules from the spec: NL-PT001, NL-PT002-2, NL-T001-2, NL-T003-3, NL-P001-2, NL-P002, NL-P002-2, NL-P002-3, NL-P003, NL-P004, NL-R001, NL-R002-2, NL-A001, NL-W001-2, NL-W002-2, NL-C003, NL-X005-2, NL-X005-3, NL-X006, NL-X010, NL-D009-2, NL-S001-4, NL-AC011-2.
- Gaps found in review, not yet in the spec: general spell check with accept.txt, consistent list markers, bare URLs in prose, product name spelling across pages, notice labels per page and site-wide, NL-I006 as its own documented rule.
- Spec open points 15 to 19 (mixed page types, token budgets, "earlier", repeated facts, landing and glossary types): defaults kept until the owner decides.

## Later: tool

- `--fix` for safe one-to-one swaps (terms, banned words with one replacement).
- Language server, VS Code and Open VSX extension.
- GitHub Action with SARIF output; pre-commit hook; GitLab template.
- Reading Vale YAML styles.
- Personal word lists in the home folder (cspell-style levels).
- Standalone binaries, Homebrew, Scoop, Docker.
- Docs site for Norma Lint, built to Norma, with one page per rule.
- Performance target check: 1,000 pages in under 10 seconds.

## Paid, later (not in this repository)

Navigation and sidebar (NV), task-flow (TF), layout (LY), most operations (OP) checks, platform navigation adapters, browser checks, hosted dashboard. See `spec/paid-later.md`.

