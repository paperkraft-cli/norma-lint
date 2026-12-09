# The .norma/ folder

Every setting and every word list Norma Lint uses lives in `.norma/` at the repository root, so a team can read and change them. `norma-lint init` copies `presets/.norma/` and sets `style_profile`. Norma Lint searches upward from the working directory for `.norma/norma.yaml`. Nothing in the engine holds a word list of its own.

```text
.norma/
  norma.yaml          settings, area switches, rule switches, parallel_groups, llms
  ignore.txt          files to skip (gitignore syntax)
  vocab/
    accept.txt        words never flagged (product names, proper nouns)
    reject.txt        words always flagged
    terms.yaml        preferred terms and their variants; distinct pairs
  lists/              every word list a rule reads (one file per list)
  templates/          one file per page type: sections, order, variants (Norma 9, 16, 25)
  rules/custom/       house rules (HOUSE-*), YAML
```

## norma.yaml

- **areas:** `prose`, `markdown`, `structure`, `consistency`, `llms`, each `on` or `off`. An area that is off skips every rule in it; its checks are reported as not assessed with the reason "area switched off".
- **rules:** a rule ID set to `off`, `suggestion`, `warning` or `error`. A rule switch beats an area switch, so one rule can stay on in an area that is off.
- **parallel_groups:** named sets of pages (globs) that must share section order (NL-X005) and title form (NL-X005-2). `sections` is `from_first`, `template:<name>`, or an explicit list; `optional` lists sections that may be missing.
- **entry_pages:** pages exempt from the orphan rule (NL-X007).
- **llms:** local paths to `llms.txt` and `llms-full.txt` (never fetched), `base_url`, `order` (`folders` or a list of paths and globs), `page_marker` and `source_line` for splitting llms-full.txt into pages, `include_optional`.
- **templates:** the variant in use per page type (Norma 25.9).
- Profile values from Norma section B: `style_profile`, `product_name`, `language.spelling`, `language.dashes`, `language.contractions`, `heading_numbers`, `max_steps_per_procedure`, `description_length`.

Full example: `presets/.norma/norma.yaml`.

## Precedence

1. `vocab/accept.txt` beats every list: an accepted word is never flagged.
2. `vocab/reject.txt` adds flags; it never removes them.
3. `vocab/terms.yaml` `distinct` pairs are never reported as variants.
4. `rules:` switches beat `areas:` switches.
5. Inline `norma-lint-disable` comments beat everything for the lines they cover.

## Files and the rules that read them

| File | What it holds | Read by |
|---|---|---|
| `ignore.txt` | Files and folders Norma Lint skips. gitignore syntax, relative to the repository root. | engine |
| `lists/abbreviations.txt` | Abbreviations that do not end a sentence (sentence splitter, NL-W005). | NL-W005 |
| `lists/action-verbs.txt` | Imperative verbs that start a step (NL-P002, NL-P002-3, NL-R002, NL-PT001). Add product verbs. | NL-P002, NL-P002-2, NL-P002-3, NL-PT001, NL-PT002-2, NL-R002, NL-X005-2 |
| `lists/advice-phrases.txt` | Advice phrasing that does not belong in reference (NL-R002-2). | NL-R002-2 |
| `lists/banned.yaml` | Banned words (Norma 7, 14.4, quick card 22). severity: warning (NL-W004) or suggestion (NL-W004-2). | NL-W004, NL-W004-2 |
| `lists/description-openers.txt` | Banned description openers (Norma 14.3, 5.2). NL-T002-3. | NL-T002-3 |
| `lists/destructive-verbs.txt` | Verbs that make a step risky (NL-P004). | NL-P004 |
| `lists/first-person.txt` | First person plural and reader-as-third-person forms (NL-W001). 'we recommend' is allowed. | NL-W001 |
| `lists/generic-alt-text.txt` | Alt text that describes nothing (AC11). | NL-AC011-2 |
| `lists/generic-headings.txt` | Headings that say nothing on their own (Norma 14.2, 5.1). NL-T001, NL-T003-4. | NL-T001, NL-T003-4 |
| `lists/heading-number-patterns.txt` | Heading starts that number a sequence (T3). Regular expressions. | NL-T003-2 |
| `lists/hiding-components.txt` | Components that hide content (A1). | NL-A001 |
| `lists/ing-nouns.txt` | -ing words allowed as the first word of a title (Norma 5.1). NL-T001-2. | NL-T001-2, NL-X005-2 |
| `lists/irregular-participles.txt` | Irregular past participles for the passive check (NL-W001-2). | NL-W001-2 |
| `lists/irreversible-phrases.txt` | Phrases that mark a warning as irreversible (NL-P004). | NL-P004 |
| `lists/link-text.txt` | Link text that does not say where it goes (Norma 5.12, W6, AC12). | NL-W006 |
| `lists/mdx-allowed-html.txt` | Lowercase HTML allowed in llms.txt and llms-full.txt (NL-LLM015). | NL-LLM015 |
| `lists/participle-adjectives.txt` | 'is <participle>' forms that are adjectives, not passives (NL-W001-2). | NL-W001-2 |
| `lists/placeholder-forms.yaml` | Placeholder forms (Norma 5.8, C3). The profile form is expected; others are flagged. | NL-C003 |
| `lists/positional-phrases.txt` | Positional references (A2). 'strong' lines are warnings; others are suggestions. | NL-A002, NL-A002-2 |
| `lists/praise.txt` | Praise and claim words (Norma 3.2, 14.2, M word list). NL-W004-3. | NL-W004-3 |
| `lists/prerequisite-headings.txt` | Headings that count as Before you begin (NL-P001). | NL-P001 |
| `lists/prerequisite-phrases.txt` | Phrases that state a role, plan or setup requirement (NL-P001-2). {role} expands from roles.txt. | NL-P001-2 |
| `lists/prompt-patterns.txt` | Line starts that are prompts in shell blocks (C1). Regular expressions. | NL-C001-2 |
| `lists/pronoun-openers.txt` | Openers that leave a section's subject unnamed (Norma 14.2, W7, D8). | NL-D008, NL-W007 |
| `lists/result-verbs.txt` | Verbs that state a visible result (NL-P002, NL-P003). | NL-P002, NL-P003 |
| `lists/roles.txt` | Role names (NL-P001-2). Add your product's roles. | NL-P001-2 |
| `lists/sequence-words.txt` | Words that join steps written as prose (NL-P002-2). | NL-P002-2 |
| `lists/shell-languages.txt` | Code block languages treated as shell for prompt checks (C1). | NL-C001-2 |
| `lists/spelling-pairs.tsv` | - | NL-S001-3 |
| `lists/step-openers.txt` | Allowed first words of a step that are not verbs (NL-P002-3). | NL-P002-3 |
| `lists/stopwords.txt` | Words ignored when comparing terms and titles. | NL-T003-3, NL-X006 |
| `lists/truncation-markers.txt` | Text that marks a truncated llms-full.txt (NL-LLM014). | NL-LLM014 |
| `lists/ui-element-types.txt` | Element types 5.6 tells you to omit after a bold label (NL-W002-2). | NL-W002-2 |
| `lists/ui-verbs.yaml` | UI verbs (Norma 5.6, W2). not: words to flag; use: what to write. | NL-W002, NL-W002-2 |
| `lists/value-in-image-phrases.txt` | Phrases that move a value into an image (D9, 14.2). | NL-D009-2 |
| `norma.yaml` | Norma Lint configuration. Lives in .norma/norma.yaml; found by searching upward from the working directory. | engine |
| `rules/custom/README.md` | Custom rules |  |
| `templates/best-practices.yaml` | - | NL-P006, NL-T004, NL-X005, NL-X010 |
| `templates/changelog.yaml` | - | NL-P006, NL-T004, NL-X005, NL-X010 |
| `templates/concept.yaml` | - | NL-P006, NL-T004, NL-X005, NL-X010 |
| `templates/faq.yaml` | - | NL-P006, NL-T004, NL-X005, NL-X010 |
| `templates/get-started.yaml` | - | NL-P006, NL-T004, NL-X005, NL-X010 |
| `templates/how-to.yaml` | How-to guide (Norma 9.3, 25.3). Headings are matched case-insensitively; <...> is any heading. | NL-P006, NL-T004, NL-X005, NL-X010 |
| `templates/landing.yaml` | - | NL-P006, NL-T004, NL-X005, NL-X010 |
| `templates/overview.yaml` | - | NL-P006, NL-T004, NL-X005, NL-X010 |
| `templates/reference.yaml` | - | NL-P006, NL-T004, NL-X005, NL-X010 |
| `templates/troubleshooting.yaml` | - | NL-P006, NL-T004, NL-X005, NL-X010 |
| `templates/tutorial.yaml` | - | NL-P006, NL-T004, NL-X005, NL-X010 |
| `vocab/accept.txt` | Words never flagged: product names, proper nouns, acronyms. One per line. Case-sensitive. | NL-S001-3, NL-T001-2, NL-T003-3, NL-W004, NL-X005-2, NL-X008-2 |
| `vocab/reject.txt` | Words or phrases always flagged as a warning (NL-W004). One per line. Case-insensitive. | NL-W004 |
| `vocab/terms.yaml` | One term per thing (Norma 7, W3, X8). | NL-T003-3, NL-W003, NL-X008, NL-X008-2 |
