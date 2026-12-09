# Decisions

Each choice made while building Norma Lint, and why. Newest last.

## D-001 Norma lives in `norma/`, unzipped flat (9 December 2026)

The v1.6 zip was unzipped into `norma/` with its top folder removed, so paths match the brief (`norma/standard/...`, `norma/tools/checks.json`).

## D-002 Spec is generated, not hand-edited

`spec/rules.yaml` and `spec/rules.md` are built by `python3 -I spec/_build/build.py` from `classify.py` (one class per check) and `rules.py` (rule entries). The build fails if a check is missing, a rule points at an unknown or manual check, a heuristic rule isn't a suggestion, or an auto or heuristic check has no rule. This keeps the 119 checks and the rules in step.

## D-003 Classes are per check; rules carry their own class

A check is `auto` only when every clause can be scored from files. Many Norma checks join an exact clause with a judgment clause (T3, C1, AC10), so they are `heuristic`. Inside such a check, a rule that finds a definite fault (bold in a heading) is an `auto` rule with warning or error severity. For `--format norma-score`: an auto check is scored 2, 1 or 0; a heuristic check is left for review with findings as evidence, even when an auto rule fired.

## D-004 Rule IDs

`NL-<family><check number, 3 digits>`, as in the brief (`NL-P002`, `NL-PT002`, `NL-W004`). A check with more than one rule adds `-2`, `-3`. A rule that serves two checks (heading levels for D3 and AC10) has one ID per check, so each check's evidence is complete; the engine reports the finding once and lists both IDs.

## D-005 Check IDs follow checks.json, not the brief

Where the brief named a different check (C3 for language tags, RD3, P4 for results), the spec uses the check Norma defines. Listed in `spec/rules.md`, "Differences between the brief and Norma".

## D-006 W5 is auto, its rule is a suggestion

Norma's thresholds (median 12, none over 25) are exact, so W5 is auto. The sentence splitter can miscount around lists, tables and abbreviations, so the rule ships as a suggestion until fixtures show it is reliable.

## D-007 Banned words split by false-positive risk

Words with no common valid use (please, simply, utilize, e.g.) are warnings (NL-W004). Words Norma bans but writers use correctly ("create a new key", "may" in legal text) are suggestions (NL-W004-2), with the 14.4 exceptions coded.

## D-008 Fourth sidebar level

27.4 allows a fourth level only for variants of one task. A linter can't tell variants, so a fourth level is reported unless its parent is listed in config `nav.variant_parents`. This is tool config, not a Norma setting.

## D-009 One h1 counts the platform title

Docusaurus and Mintlify render the frontmatter title as the page's h1 unless the body has one. D3 and AC10 count that rendered title, so a body `# Title` plus frontmatter title is two h1s only where the platform renders both.

## D-010 Free scope (9 December 2026)

The free linter covers prose, Markdown, page structure, cross-page consistency, llms.txt and llms-full.txt. Every NV, TF and LY rule, the platform adapters, and rules that read platform config (PT3, X2, X3, the D9 platform setting) moved to `spec/paid-later.md`. The OP rules also moved: they read CI files and operations data, which are outside the five free areas. Checks with no free rule are reported as `not_assessed`, reason "outside the free scope".

## D-011 llms.txt order without navigation

NL-NV017 (llms.txt follows the navigation) is replaced by NL-LLM003: order by `folders` (depth first, index first, then frontmatter `order` or `sidebar_position`, then file name) or an explicit list in `norma.yaml`. It still maps to NV17, now heuristic, because folders stand in for the navigation.

## D-012 llms-full.txt page splitting

llms-full.txt has no standard page separator. Pages are split on `llms.page_marker` (default an H1) with an optional `llms.source_line` (default `Source: <url>`) that gives the page URL. Pages are matched to llms.txt by URL when a source line exists, else by title. The llms-full rules map to D10 (full page, truncation, MDX, fences), D11 (same pages) and NV17 (order).

## D-013 Configuration moves into .norma/

`norma.config.yaml` from the first brief becomes `.norma/norma.yaml`. Config `exclude` becomes `.norma/ignore.txt`; `terminology.preferred` becomes `.norma/vocab/terms.yaml`; `severity_overrides` becomes `rules:`. Every word list a rule reads is a file in `.norma/lists/`; the build fails if a rule names a list file that `presets/.norma/` lacks. `lists/` is my addition to your layout, so the word lists sit apart from vocab.

## D-014 Cross-page term variants

NL-X008-2 groups surface forms that normalise to one key (lowercase, hyphens and spaces removed) and reports a group when each form appears at least twice and the term is not in `terms.yaml`. Noun and verb pairs (setup and set up) are listed as `distinct` in `terms.yaml` so they are never reported.

## D-015 Owner answers applied to word lists (9 December 2026)

Pronoun openers: only It, This, These, They. Generic headings: Overview (only under an h1 of the same name), Introduction, Details, More, Notes, Misc. Praise list approved; "simply" and "just" stay in the banned list so they are reported once.

## D-016 Licence and phasing (9 December 2026)

Code licence: MIT, copyright Paperkraft. Release in phases; v0.1 ships the engine, formats, outputs and the definite rules. The rest is listed in ROADMAP.md.

## D-017 OP2 and broken links are free page rules (9 December 2026)

NL-OP002 (frontmatter `last_updated`, `lastUpdated` or `last_update` present) is in the free scope; other OP checks stay paid-later. Internal links that point to no page are reported as NL-X007-2 under X7, since a broken link breaks reachability. Files that fail to parse are reported as NL-I006 (error, other rules skipped, exit 1).

## D-018 GitHub org and names (9 December 2026)

GitHub org: `paperkraft-cli` (open source). `paperkraft` on GitHub belongs to an unrelated personal account. Repo: `paperkraft-cli/norma-lint`. npm package: `norma-lint` (unscoped; `norma` is taken). Command: `norma`. Copyright holder: Paperkraft.

## D-019 Custom rule format follows Vale's model (9 December 2026)

From docs.vale.sh/topics/styles. Custom rules in `.norma/rules/custom/` will use the same shape so Vale users can read them: `extends` names a check type (existence, substitution, occurrence, repetition, consistency, conditional, capitalization, metric); fields `message`, `level`, `scope`, `link`, `tokens`, `swap`, `ignorecase`, `nonword`, `exceptions`, `limit`. Two ideas taken as well: a rule can extend another rule and add or remove list entries (`tokens+`, `tokens-`), and scopes combine with `&` (and), `~` (not) and lists (or). Norma adds its own check types for structure, cross-page and llms rules. Vale's built-in style (Terms, Avoid, Spelling, Repetition from vocab) maps to NL-W003, NL-W004, the planned spell check and a repetition rule.

## D-020 What part 1 does not do yet (9 December 2026)

Positions inside JSX attributes point at the element, not the attribute. Long messages break the column alignment in terminal output. Both are cosmetic and stay for part 5.
