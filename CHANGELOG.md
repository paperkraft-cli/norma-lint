# Changelog

Norma Lint follows semantic versioning. Rule IDs are never reused, and the JSON output only gains fields within a major version.

## Unreleased

- Checks against Norma 1.7. New `.norma/` folders say `standard: "1.7"`, and the report footer shows the version from the config.
- NL-S001-7 no longer flags a word that starts a hyphenated file name, such as "llms" in `llms-full.txt`.
- The built-in tech words now include outdent, standup, subtask and workstream.
- `norma-lint explain`, the text report and the JSON output no longer show the standard's check and section numbers. JSON findings drop the `check` and `section` fields.
- The default word lists and templates no longer cite section numbers in their comments. `init --update` refreshes them unless you edited them.

## 0.2.1 (9 December 2026)

- `--format github` writes GitHub Actions annotations, so findings show on the changed lines of a pull request.
- `norma-lint init --update` refreshes the lists and templates in `.norma/` after an upgrade. It replaces only files that were not edited, lists the ones it kept, and never touches `norma.yaml`, `vocab/` or `ignore.txt`. `--overwrite` replaces edited files too.
- NL-PT002 reports once for the site when no page declares a type, in place of one finding per page.
- `--format line` prints one finding per line as `file:line:column: severity: message [rule]`, so terminals and editors can link each finding.
- The package description, README and CLI help describe Norma without the company name.

## 0.2.0 (9 December 2026)

Adds page structure, cross-page and llms.txt checks: all five areas of the free scope are now covered.

- Naming files on the command line (`norma-lint lint docs/a.md`) still reads the rest of the site, so cross-page rules judge against every page; findings are reported for the named files only.
- Faster: each word list is matched in one pass, spelling verdicts are kept for the whole run, and sentence-start checks no longer rescan the text. 1,156 files take about 7 s; 1,000 typical pages take about 1 s.
- Fixed: a `<video>` written on one line in Markdown was not checked for captions; "Before you begin:" with a colon was not seen as the prerequisites section; overlapping list entries such as "please" and "please note" were reported twice.
- Tests: a good-site fixture that must give no findings and a bad-site fixture that must trigger every rule.
- New rules: NL-W004-4 (phrases that read as machine-written, from the editable `lists/ai-tells.txt`; suggestion), NL-S001-8 (repeated words such as "the the"), NL-I006-2 (leftover merge-conflict markers; error).
- Page structure rules, read against the page's declared `type:` and the templates in `.norma/templates/`: NL-PT002 (page type), NL-T001, NL-T001-2, NL-T001-3 (titles), NL-T002 to NL-T002-4 (description present, length, opener, product name), NL-T003-2, NL-T003-4, NL-T003-5, NL-T003-6 (headings), NL-T004 (part order), NL-P001 (prerequisites first), NL-P005 (step count), NL-P006 (closing section and Verify), NL-R002 and NL-R002-2 (no steps or advice on reference pages), NL-A001 (main answer hidden in tabs or accordions), NL-D012 (token budget).
- Cross-page rules: NL-D001 (duplicate titles and descriptions), NL-X007-2 (internal links, including component hrefs, that point to no page), NL-X007 (pages no other page links to), NL-X005 and NL-X005-3 (parallel and sibling pages share sections), NL-X008 and NL-X008-2 (term variants across the site), NL-X006 (the same paragraph or list on several pages).
- llms.txt and llms-full.txt rules: NL-LLM001 (format), NL-LLM002 (dead entries), NL-LLM003 (order, when `llms.order` is set), NL-D011 (every page listed with a description), NL-LLM010 to NL-LLM016 (llms-full.txt present, same pages and order, every heading and code block present, nothing cut off, no leftover MDX, closed code fences). Checks run when the files exist (`llms.enabled: auto`), so generated files can be checked by pointing `llms.txt` and `llms.full` at the build output.
- New `links` settings: `base_path` for absolute links and `ignore` for routes served another way.
- NL-S001 also reports a spaced hyphen used as a dash. NL-S001-3 reports each word once and skips all-caps words.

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

Page structure, cross-page and llms.txt rules come in later releases.
