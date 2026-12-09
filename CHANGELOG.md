# Changelog

Norma Lint follows semantic versioning. Rule IDs are never reused, and the JSON output only gains fields within a major version.

## 0.1.0 (9 December 2026)

First release. Checks Markdown and MDX files against Norma 1.6.

- Commands: `norma-lint lint`, `init`, `rules`, `explain`. `norma` is a short alias.
- Output: terminal and `--format json`. Exit code 0 when clean, 1 with errors or more warnings than `--max-warnings`, 2 when the config or a path is wrong.
- `.norma/` folder: `norma.yaml` with area and rule switches and `min_level`, `vocab/accept.txt`, `vocab/reject.txt`, `vocab/terms.yaml`, editable word lists in `lists/`, `ignore.txt`. Inline `norma off`, `norma on` and `norma off-next-line` comments, in HTML or MDX form.
- Files that fail to parse are reported as NL-I006; the other files are still checked. A rule that fails on a file is reported as NL-I000 and the run goes on.
- `lint` exits 2 when no Markdown or MDX files match, and when a named file is not Markdown or MDX. An unknown rule ID in `norma.yaml` prints a warning.
- Markdown rules: NL-T003, NL-C001, NL-C001-2, NL-C002, NL-C002-2, NL-D003, NL-AC009, NL-AC011, NL-AC013, NL-AC015.
- Prose rules: NL-W001, NL-W001-2, NL-T003-3, NL-W002, NL-W003, NL-W004, NL-W004-2, NL-W004-3, NL-W005, NL-W006, NL-W007, NL-S001, NL-S001-2, NL-S001-3, NL-S001-4, NL-A002, NL-A002-2, NL-D009-2.
- Spelling and contractions: NL-S001-5 (no contractions when `language.contractions: off`), NL-S001-6 (contractions used consistently), NL-S001-7 (spelling, offline, with Hunspell dictionaries for en-US and en-GB, `lists/tech-words.txt`, `lists/tech-acronyms.txt` and `vocab/accept.txt`). A page that looks like it is not in English is reported once instead of word by word.

Page structure, cross-page and llms.txt rules come in later releases. See ROADMAP.md.
