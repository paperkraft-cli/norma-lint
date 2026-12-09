# Norma Lint rule specification (free scope)

Generated from `spec/_build/` by `python3 -I spec/_build/build.py`. Source: Norma 1.6, `norma/tools/checks.json` (119 checks).

Free scope covers five areas: **prose**, **markdown**, **structure** (page structure), **consistency** (cross-page) and **llms** (llms.txt and llms-full.txt). Navigation, sidebar, layout, task flow, platform adapters and operations are in `spec/paid-later.md`. The editable files every rule reads are in `spec/norma-folder.md`.

## Classes

- **auto**: the free linter can score the check 2, 1 or 0 from source files and `.norma/`.
- **heuristic**: the free linter finds likely faults in part or all of the check; a person confirms.
- **manual**: needs judgment, the product, the original source or a rendered browser. Reported as `not_assessed`.
- **paid-later**: every rule for the check is in `spec/paid-later.md`. The free linter reports it as `not_assessed`, reason "outside the free scope".

## Counts

| Class | Free scope | Before (phase 0) |
|---|---|---|
| auto | 11 | 31 |
| heuristic | 35 | 48 |
| manual | 39 | 40 |
| paid-later | 34 | 0 |
| **Total** | **119** | **119** |

Free rules: 83 (53 auto, 30 heuristic). Severity: 11 error, 40 warning, 32 suggestion.

By area: prose 19, markdown 14, structure 30, consistency 9, llms 11.

Moved to paid-later: 37 rules.

## Checks by class

| Check | Dimension | Level | Weight | Class | Why |
|---|---|---|---|---|---|
| PT1 (critical) | page_types | page | 3 | heuristic | Signal counting in 1.11 finds likely mixed pages; a person decides. |
| PT2 | page_types | page | 2 | heuristic | Compares the declared type with the 1.11 signals; signals can mislead. |
| PT3 | page_types | site | 3 | paid-later | All rules for this check need the navigation, an adapter, CI files or operations data. See spec/paid-later.md. |
| PT4 | page_types | site | 2 | manual | Whether an area has tasks, settings or errors is a judgment about the product. |
| T1 | structure | page | 3 | heuristic | Some title forms are mechanical (How to, -ing first word, Overview alone); verb phrase versus noun phrase needs a person. |
| T2 | structure | page | 3 | heuristic | Presence, length, banned opener and product name are mechanical; 'answer first' is a judgment. |
| T3 | structure | page | 2 | heuristic | Bold, code, links, numbers and level order are mechanical; sentence case needs a names list; 'say something' is a judgment. |
| T4 | structure | page | 2 | auto | Order of the named parts in 14.1 (Before you begin, sections, Next steps or Related) is read from headings. |
| P1 | structure | page | 3 | heuristic | Roles, plan and setup words outside Before you begin can be flagged; the vocabulary is not defined in Norma. |
| P2 | structure | page | 3 | heuristic | Numbered list is mechanical; one action, imperative and location first need word lists, not grammar. |
| P3 | structure | page | 2 | heuristic | Norma ties the check to the source. Without it, a step that ends at the action can only be flagged for review. |
| P4 | structure | page | 3 | heuristic | A warning after the step it concerns can be found by position; what is risky is a word-list guess. |
| P5 | structure | page | 1 | auto | Counts top-level items in each ordered list against max_steps_per_procedure (default 10). |
| P6 | structure | page | 2 | auto | Last h2 must be Next steps (task pages, with Verify on how-to) or Related / See also (others). |
| R1 | structure | page | 3 | heuristic | Heading sequences of repeated entries can be compared; 'one layout' across tables and prose needs a person. |
| R2 | structure | page | 3 | heuristic | Ordered lists of imperative steps on reference and concept pages are mechanical; 'advice' is a word-list guess. |
| X5 | structure | site | 2 | heuristic | Section order of siblings is comparable; parallel title form needs grammar. |
| X6 | structure | site | 2 | heuristic | Repeated paragraphs and step lists across pages can be found by hashing; what is a 'fact' is a judgment. |
| X10 | structure | site | 2 | heuristic | Template variants (Section 25) leave heading and component signatures that can be compared; some variants overlap. |
| W1 | style | page | 2 | heuristic | Will, we, the user and common passive forms can be flagged; voice and tense need grammar. |
| W2 | style | page | 2 | heuristic | Wrong verbs per profile are a word list; whether the object is a UI label, and bold, need context. |
| W3 | style | page | 3 | auto | Applies the configured terminology list. With no list the check is not assessed. |
| W4 | style | page | 2 | auto | Banned words, praise words, emoji and exclamation marks are lists. Some words carry their own lower severity. |
| W5 | style | page | 1 | auto | Word counts are deterministic once the splitter is fixed. Severity stays at suggestion; see D-006. |
| W6 | style | page | 1 | heuristic | 'here', 'click here', 'this page' and bare URLs are definite faults; 'names the destination' needs a person. |
| W7 | style | page | 2 | heuristic | A section that opens with It, This, They or These is flagged; other openers need a person. |
| C1 | style | page | 2 | heuristic | Language tag and prompt are mechanical; 'file label where it applies' needs a person. |
| C2 | style | page | 1 | heuristic | A code block with no sentence before it is mechanical; 'saying what it does' needs a person. |
| C3 | style | page | 1 | heuristic | Mixed placeholder forms can be found; telling a placeholder from literal code is a guess. |
| S1 | style | page | 1 | heuristic | Dashes and ambiguous dates are mechanical; spelling locale is a word list; number style has many exceptions. |
| X8 | style | site | 3 | auto | Site total of W3 across every page. |
| NV1 | navigation | site | 1 | paid-later | All rules for this check need the navigation, an adapter, CI files or operations data. See spec/paid-later.md. |
| NV2 (critical) | navigation | site | 3 | manual | Whether the top level follows one rule is a judgment. |
| NV3 | navigation | site | 2 | paid-later | All rules for this check need the navigation, an adapter, CI files or operations data. See spec/paid-later.md. |
| NV4 | navigation | site | 1 | paid-later | All rules for this check need the navigation, an adapter, CI files or operations data. See spec/paid-later.md. |
| NV5 | navigation | site | 3 | paid-later | All rules for this check need the navigation, an adapter, CI files or operations data. See spec/paid-later.md. |
| NV6 | navigation | site | 2 | paid-later | All rules for this check need the navigation, an adapter, CI files or operations data. See spec/paid-later.md. |
| NV7 | navigation | site | 2 | paid-later | All rules for this check need the navigation, an adapter, CI files or operations data. See spec/paid-later.md. |
| NV8 | navigation | site | 2 | paid-later | All rules for this check need the navigation, an adapter, CI files or operations data. See spec/paid-later.md. |
| NV9 | navigation | site | 3 | paid-later | All rules for this check need the navigation, an adapter, CI files or operations data. See spec/paid-later.md. |
| NV10 (critical) | navigation | site | 3 | paid-later | All rules for this check need the navigation, an adapter, CI files or operations data. See spec/paid-later.md. |
| NV11 | navigation | site | 2 | paid-later | All rules for this check need the navigation, an adapter, CI files or operations data. See spec/paid-later.md. |
| NV12 | navigation | site | 2 | paid-later | All rules for this check need the navigation, an adapter, CI files or operations data. See spec/paid-later.md. |
| NV13 | navigation | site | 2 | manual | Breadcrumbs are rendered by the platform. |
| NV14 | navigation | site | 2 | manual | Switcher devices are rendered; version counts alone do not settle it. |
| NV15 | navigation | site | 2 | manual | N6 rules are judgments about audience areas. |
| NV16 | navigation | site | 2 | manual | Needs a tree test or desk check on record. |
| NV17 | navigation | site | 1 | heuristic | llms.txt order is checked against folders or a configured list, a stand-in for the navigation. |
| NV18 | navigation | site | 3 | paid-later | All rules for this check need the navigation, an adapter, CI files or operations data. See spec/paid-later.md. |
| X1 | navigation | site | 2 | manual | Needs the revamp's structure-changes table and the source set. |
| X2 (critical) | navigation | site | 3 | paid-later | All rules for this check need the navigation, an adapter, CI files or operations data. See spec/paid-later.md. |
| X3 | navigation | site | 2 | paid-later | All rules for this check need the navigation, an adapter, CI files or operations data. See spec/paid-later.md. |
| X7 | navigation | site | 3 | heuristic | Orphan pages (no inbound link) are found; 'reachable from the sidebar' needs the navigation (paid-later). |
| TF1 | navigation | site | 3 | paid-later | All rules for this check need the navigation, an adapter, CI files or operations data. See spec/paid-later.md. |
| TF2 | navigation | site | 1 | paid-later | All rules for this check need the navigation, an adapter, CI files or operations data. See spec/paid-later.md. |
| TF3 | navigation | site | 2 | paid-later | All rules for this check need the navigation, an adapter, CI files or operations data. See spec/paid-later.md. |
| TF4 | navigation | site | 2 | manual | Whether a job has more than one way is a judgment. |
| TF5 | navigation | site | 2 | paid-later | All rules for this check need the navigation, an adapter, CI files or operations data. See spec/paid-later.md. |
| TF6 | navigation | site | 1 | manual | Whether pages are variants of one task is a judgment. |
| TF7 | navigation | site | 2 | paid-later | All rules for this check need the navigation, an adapter, CI files or operations data. See spec/paid-later.md. |
| TF8 | navigation | site | 1 | paid-later | All rules for this check need the navigation, an adapter, CI files or operations data. See spec/paid-later.md. |
| LY1 | layout | site | 2 | manual | Rendered layout. |
| LY2 | layout | site | 2 | manual | Rendered frame. |
| LY3 | layout | site | 2 | manual | Rendered search. |
| LY4 | layout | site | 1 | paid-later | All rules for this check need the navigation, an adapter, CI files or operations data. See spec/paid-later.md. |
| LY5 | layout | site | 2 | paid-later | All rules for this check need the navigation, an adapter, CI files or operations data. See spec/paid-later.md. |
| LY6 (critical) | layout | site | 3 | manual | Rendered sidebar state. |
| LY7 | layout | site | 2 | paid-later | All rules for this check need the navigation, an adapter, CI files or operations data. See spec/paid-later.md. |
| LY8 | layout | site | 2 | manual | Rendered homepage. |
| LY9 | layout | site | 3 | manual | Rendered order of breadcrumbs, title, description and page tools. |
| LY10 | layout | site | 2 | manual | Rendered page tools. |
| LY11 | layout | site | 1 | manual | Rendered right rail. |
| LY12 | layout | site | 2 | paid-later | All rules for this check need the navigation, an adapter, CI files or operations data. See spec/paid-later.md. |
| LY13 | layout | site | 2 | manual | Rendered API reference layout. |
| LY14 | layout | site | 2 | manual | API reference is usually generated; the rendered header decides. |
| LY15 (critical) | layout | site | 3 | manual | Narrow-screen rendering. |
| LY16 | layout | site | 1 | paid-later | All rules for this check need the navigation, an adapter, CI files or operations data. See spec/paid-later.md. |
| LY17 | layout | site | 2 | manual | Rendered sidebar controls. |
| LY18 | layout | site | 2 | paid-later | All rules for this check need the navigation, an adapter, CI files or operations data. See spec/paid-later.md. |
| LY19 | layout | site | 2 | paid-later | All rules for this check need the navigation, an adapter, CI files or operations data. See spec/paid-later.md. |
| LY20 | layout | site | 1 | manual | Rendered language selector and its memory. |
| A1 | discovery | page | 3 | heuristic | A page whose only steps or main table sit inside Tabs, details or an accordion is flagged. |
| A2 | discovery | page | 2 | heuristic | Positional phrases are a word list; 'earlier' and 'below' have valid uses. |
| D1 | discovery | site | 3 | heuristic | Uniqueness and length are mechanical; 'answer first' needs a person. |
| D2 | discovery | site | 2 | manual | Whether the outcome is stated is a judgment. |
| D3 | discovery | site | 2 | auto | One h1 (counting the platform-rendered title) and no skipped levels. |
| D4 | discovery | site | 3 | manual | Canonical URLs are in the built HTML. |
| D5 (critical) | discovery | site | 3 | manual | Needs the rendered page without scripts. |
| D6 (critical) | discovery | site | 3 | manual | Needs the built sitemap and robots rules. |
| D7 | discovery | site | 1 | manual | Needs the built structured data. |
| D8 | discovery | site | 2 | heuristic | Same rule as W7. |
| D9 | discovery | site | 2 | heuristic | 'See the screenshot' phrases are found; the platform's last-updated setting is paid-later. |
| D10 | discovery | site | 2 | heuristic | llms-full.txt is checked for full pages, order, truncation, MDX and fences; per-page Markdown versions need the built site. |
| D11 | discovery | site | 1 | auto | Every published page appears in llms.txt with a description. |
| D12 | discovery | site | 1 | auto | Characters divided by four against the 23.4 budgets, for the three page types that have one. |
| AC1 | accessibility | site | 2 | manual | Rendered. |
| AC2 (critical) | accessibility | site | 3 | manual | Rendered. |
| AC3 | accessibility | site | 2 | manual | Rendered. |
| AC4 | accessibility | site | 2 | manual | Needs rendered navigation and search. |
| AC5 | accessibility | site | 2 | manual | Rendered. |
| AC6 | accessibility | site | 2 | manual | Rendered. |
| AC7 | accessibility | site | 2 | manual | Rendered. |
| AC8 | accessibility | site | 3 | manual | Rendered. |
| AC9 | accessibility | site | 2 | heuristic | Title presence is mechanical; the page language is platform config; 'names it' needs a person. |
| AC10 | accessibility | site | 2 | heuristic | One h1 and no skipped levels are mechanical; 'headings describe their section' needs a person. |
| AC11 | accessibility | site | 3 | heuristic | Missing alt is mechanical; empty Markdown alt may be decorative or a fault. |
| AC12 | accessibility | site | 2 | heuristic | Same rule as W6. |
| AC13 | accessibility | site | 1 | auto | Markdown tables always have a header row; HTML tables are checked for th. |
| AC14 | accessibility | site | 2 | manual | Rendered component state. |
| AC15 | accessibility | site | 2 | heuristic | HTML video without a captions track is mechanical; embedded players need a browser. |
| AC16 | accessibility | site | 1 | manual | Rendered motion. |
| OP1 | operations | site | 3 | paid-later | All rules for this check need the navigation, an adapter, CI files or operations data. See spec/paid-later.md. |
| OP2 | operations | site | 2 | paid-later | All rules for this check need the navigation, an adapter, CI files or operations data. See spec/paid-later.md. |
| OP3 | operations | site | 3 | paid-later | All rules for this check need the navigation, an adapter, CI files or operations data. See spec/paid-later.md. |
| OP4 | operations | site | 2 | paid-later | All rules for this check need the navigation, an adapter, CI files or operations data. See spec/paid-later.md. |
| OP5 | operations | site | 2 | paid-later | All rules for this check need the navigation, an adapter, CI files or operations data. See spec/paid-later.md. |
| OP6 | operations | site | 2 | manual | Whether someone reads feedback is not in the files. |
| OP7 | operations | site | 1 | paid-later | All rules for this check need the navigation, an adapter, CI files or operations data. See spec/paid-later.md. |
| OP8 | operations | site | 1 | manual | A review schedule is not in the files. |

## Vague points (pending your answers)

Your answers were not attached. Each point keeps the phase 0 default until they arrive.

| # | Where | What is vague | Default for now |
|---|---|---|---|
| 1 | T2, D1 | "Answer first" has no test. | Not linted. |
| 2 | T3, AC10 | Headings that "say something" or "describe their section". | Only a fixed list of generic headings is linted (NL-T003-4). Is that list right? |
| 3 | T3, 4.4 | Sentence case versus proper nouns. Norma says match the UI's capitalisation, which the linter can't see. | Suggestion only, with a names list from config and bold labels on the site. |
| 4 | P1, 5.4 | "Roles, plan and setup" has no vocabulary. | A default phrase list plus roles from config; suggestion when there is no Before you begin section. |
| 5 | P2, 5.5 | "One action", "imperative" and "location first" need grammar. No word list in Norma. | A base verb list plus profile UI verbs; suggestion. |
| 6 | P3 | "Wherever the source provides one": a linter has no source. | Flags a list with no result in any step and no Verify section; suggestion. |
| 7 | P4 | "Risky step" is not defined. | Destructive verbs list plus warnings that say they can't be undone. |
| 8 | C1 | "File label where it applies": which blocks belong to a file. | Not linted. |
| 9 | C3 | What counts as a placeholder, and what "explained" means. | Mixed forms and wrong form are flagged as suggestions; explanation not checked. |
| 10 | W4, C quick card 22, 14.4 | "new", "will", "should", "may", "once", "since" are banned but have many valid uses ("create a new key"). 14.4 allows "lets you" once per page and "ensure" under Before you begin. | Split: unambiguous words warn (NL-W004); these suggest (NL-W004-2) with the 14.4 exceptions coded. |
| 11 | W4, 3.2 | "Praise" has no full list. Only M lists powerful, seamless, robust, simple, easy. | A short fixed list; please extend or approve it. |
| 12 | W5, 4.3 | Which text counts as a sentence: list items, table cells, notices? Is the median per page or per section? | Prose paragraphs, list items with a verb and four or more words, and notices; median per page. |
| 13 | S1, 14.4 | "Zero to nine in words" has exceptions Norma lists only in part (units, tables, code). | Suggestion only, with steps, versions and dates also excluded. |
| 14 | W7, D8 | "Names its subject" beyond the "It" and "This" openers. | Only the pronoun openers are linted. |
| 15 | PT1, 1.11 | "More than about one fifth the wrong kind": counted by sentences, words or blocks? Which blocks count? | Counted by sentences in prose and list items; suggestion. |
| 16 | D12, 23.4 | Budgets name "quickstart", "concept" and "one API reference page". Is quickstart the get-started type? Other types have no budget. | get-started = quickstart; other types NA. |
| 17 | A2 against G word list | A2 bans "earlier"; the G word list allows "earlier" and "later" for version ranges. | Only flagged when followed by section, step, example, table, image, code or command. |
| 18 | X6 | "No fact is stated on two pages": what is a fact. | Repeated paragraphs of 25+ words and repeated step lists; suggestion. |
| 19 | Page types, Section 1 and 2.4 | Your brief lists glossary and landing as types. 2.4's frontmatter lists configuration, not glossary or landing. checks.json's eval uses mixed. | Accept all of them; landing and glossary use the overview and reference rules. Please confirm. |

## Differences between the brief and Norma

- Code blocks declare a language: your brief maps this to C3. In Norma it is C1 (C3 is placeholders). Spec uses C1.
- Sentence over 25 words: your brief says RD3. There is no RD3 in checks.json. Spec uses W5.
- Numbered list with no result statement: your brief says P4. P4 is warning placement; results are P3. Spec uses P3.
- No headings with numbers is listed as profile G only. T3 is shared by both profiles in Gate B, so the spec applies it to G and M, with heading_numbers: on turning it off.
- Last-updated date "where the profile requires it": the Norma profile has no such setting; OP2 asks for it on every page. Spec checks every page.
- checks.json in the v1.6 zip says standard_version 1.5. The changelog says checks and weights are unchanged in 1.6, so this is a label only.
- D3, AC10, AC11 and AC12 are site-level in checks.json, scored across sampled pages. The rules run per page; the score output aggregates them (30.5).
- Gate A I6 (the page parses) is not in checks.json. The engine reports parse failures as NL-I006 (error, exit 2 on unreadable config only). Please confirm you want it.

## Rules

## Area: prose

### NL-W001 (W1, heuristic, suggestion)

- **Area:** prose · **Level:** page · **Profiles:** G, M · **Applies to:** all · **Section:** 4.1
- **Detects:** Future tense ('will' + verb), first person plural ('we', 'let's', 'our' outside 'we recommend'), and 'the user' addressing the reader.
- **Does not flag:** 'We recommend' (allowed by 4.1). 'will' as a noun. Quoted UI text and error messages. Code.
- **Message:** Use "you" and the present tense: {match}.
- **Reads:** `.norma/lists/first-person.txt`
- **Bad:** `The API will return a 201.` · `In this article we will learn about caching.` · `The user should then enable the toggle.`
- **Good:** `The API returns a 201 status code.` · `You can turn on editing.`
- **Example source:** `norma/eval/items.jsonl` STY-G-01

### NL-W001-2 (W1, heuristic, suggestion)

- **Area:** prose · **Level:** page · **Profiles:** G, M · **Applies to:** all · **Section:** 4.2
- **Detects:** Likely passive voice: a form of 'be' followed by a past participle (regular -ed or a list of irregular participles), with 'by' or with no subject named in the sentence.
- **Does not flag:** Passives where the actor is unknown or irrelevant are allowed by 4.2, so this rule only suggests. Adjectives such as 'is required', 'is enabled'.
- **Message:** Possible passive voice: "{match}". Say who does what.
- **Reads:** `.norma/lists/irregular-participles.txt`, `.norma/lists/participle-adjectives.txt`
- **Bad:** `The key is rotated by the owner.`
- **Good:** `The owner rotates the key.`

### NL-W002 (W2, auto, warning)

- **Area:** prose · **Level:** page · **Profiles:** G, M · **Applies to:** all · **Section:** 5.6
- **Detects:** Profile G: 'click on', 'hit' (for a control), 'check' or 'uncheck' for checkboxes, 'toggle' as a verb, 'navigate to'. Profile M: 'click', 'tap', 'hit', 'press' for UI controls, 'navigate to', 'uncheck', 'deselect', 'enable'/'disable' for toggles, 'type in'. Each from the profile's word list.
- **Does not flag:** The words in code, in quoted UI text, and 'press' with a key name (both profiles). Profile M: 'click' when the sentence names a mouse ('right-click', 'with the mouse').
- **Message:** Use "{use}", not "{not}" ({profile} UI verbs).
- **Reads:** `.norma/lists/ui-verbs.yaml`
- **Bad:** `Click on the Share button.` · `Navigate to the Settings page. (M)`
- **Good:** `Click **Share**.` · `Go to **Settings**. (M)`
- **Example source:** `norma/eval/items.jsonl` STY-M-02

### NL-W002-2 (W2, heuristic, suggestion)

- **Area:** prose · **Level:** page · **Profiles:** G, M · **Applies to:** all · **Section:** 5.6
- **Detects:** A UI verb (click, select, tap, choose, open) followed by a capitalised word or quoted text that is not bold, or by 'the **X** button/link/tab' with the element type kept where 5.6 omits it.
- **Does not flag:** Bold labels. Product names. Menu paths in bold. Element types the profile keeps ('the **File** menu', 'the **Settings** tab').
- **Message:** UI label may need bold and no element type: "{match}".
- **Reads:** `.norma/lists/ui-verbs.yaml`, `.norma/lists/ui-element-types.txt`
- **Bad:** `Click the Share button.` · `Click "Save".`
- **Good:** `Click **Share**.` · `Click **Save**.`
- **Example source:** `norma/eval/items.jsonl` STY-G-01

### NL-W003 (W3, auto, warning)

- **Area:** prose · **Level:** page · **Profiles:** G, M · **Applies to:** all · **Section:** 7
- **Detects:** A non-preferred variant from .norma/vocab/terms.yaml, matched case-insensitively on word boundaries in prose and headings.
- **Does not flag:** Code, URLs, frontmatter keywords (old names belong there, 14.2), quoted error messages, and the preferred term itself.
- **Message:** Use "{preferred}", not "{variant}".
- **Reads:** `.norma/vocab/terms.yaml`
- **Bad:** `Log in with your SSO account. (preferred: sign in)`
- **Good:** `Sign in with your SSO account.`

### NL-W004 (W4, auto, warning)

- **Area:** prose · **Level:** page · **Profiles:** G, M · **Applies to:** all · **Section:** 7
- **Detects:** Banned words and phrases from lists/banned.yaml (shared plus the profile's section; Section 7 and 14.4) and vocab/reject.txt: please, simply, just, easy, easily, quick, quickly, currently, soon, utilize, leverage, in order to, e.g., i.e., etc., whitelist, blacklist, master/slave, and the profile's other 'Not' entries.
- **Does not flag:** Code, URLs, quoted UI text and error messages. 'just' in 'adjust'. Words listed with their own lower severity in the profile (see NL-W004-2).
- **Message:** Avoid "{word}"{replacement}.
- **Reads:** `.norma/lists/banned.yaml`, `.norma/vocab/reject.txt`, `.norma/vocab/accept.txt`
- **Bad:** `Please simply click Share.` · `You can utilize lists in order to group tasks. (M)`
- **Good:** `Click **Share**.` · `Use lists to group tasks.`
- **Example source:** `norma/eval/items.jsonl` STY-G-01

### NL-W004-2 (W4, heuristic, suggestion)

- **Area:** prose · **Level:** page · **Profiles:** G, M · **Applies to:** all · **Section:** 14.4
- **Detects:** Words Norma bans that have common valid uses: new, should, will, may, once, since, there is/there are as openers (M), lets you (more than once per page).
- **Does not flag:** Same exclusions as NL-W004. 'may' in legal or policy text (pages typed legal or excluded). 'new' directly before a UI label that contains it.
- **Message:** "{word}" is on Norma's avoid list. {why}
- **Reads:** `.norma/lists/banned.yaml`
- **Bad:** `The new editor is currently in beta.` · `You should rotate keys every 90 days.`
- **Good:** `Rotate keys every 90 days.`

### NL-W004-3 (W4, auto, warning)

- **Area:** prose · **Level:** page · **Profiles:** G, M · **Applies to:** all · **Section:** 3.2
- **Detects:** Exclamation marks in prose, emoji, and praise words from lists/praise.txt (powerful, seamless, robust, effortless, best-in-class, super, amazing, blazing).
- **Does not flag:** '!' in code, URLs, MDX comments, '!=' and image syntax. Emoji inside quoted UI labels.
- **Message:** Remove {what}. Norma pages carry no praise, emoji or exclamation marks.
- **Reads:** `.norma/lists/praise.txt`
- **Bad:** `Guests are super useful!` · `We are the fastest platform in the world.`
- **Good:** `Guests can comment on tasks.`
- **Example source:** `norma/eval/items.jsonl` FID-01

### NL-W005 (W5, auto, suggestion)

- **Area:** prose · **Level:** page · **Profiles:** G, M · **Applies to:** all · **Section:** 4.3
- **Detects:** A prose sentence over 25 words, using the deterministic splitter. Also reports the page median when it is over 12 words.
- **Does not flag:** Code, tables, headings, list items that are not sentences (no verb, or under four words), URLs (counted as one word), and quoted error messages.
- **Message:** Sentence has {n} words. Norma's limit is 25; aim for 12.
- **Reads:** `.norma/lists/abbreviations.txt`
- **Bad:** `Customize the color of your organization's labels so that everyone on the team can see at a glance which project each task belongs to and when it is due.`
- **Good:** `Set a label color for each project. Everyone on the team sees it on the task.`

### NL-W006 (W6, auto, warning)

- **Area:** prose · **Level:** page · **Profiles:** G, M · **Applies to:** all · **Section:** 5.12
- **Detects:** Link text that is 'here', 'click here', 'this page', 'this document', 'this link', 'link', 'read more', 'more', or a bare URL used as link text.
- **Does not flag:** Autolinks in code. Link text that contains these words with more ('the rate limits page').
- **Message:** Link text "{text}" does not say where it goes. Use the page title.
- **Reads:** `.norma/lists/link-text.txt`
- **Bad:** `See [here](https://example.com/api) for more.`
- **Good:** `For more information, see [API reference](/api).`
- **Example source:** `norma/eval/items.jsonl` STY-G-02

### NL-W007 (W7, heuristic, suggestion)

- **Area:** prose · **Level:** page · **Profiles:** G, M · **Applies to:** all · **Section:** 14.2
- **Detects:** The first sentence after a heading (or the first sentence of the intro) starts with 'It', 'This', 'These', 'They', 'That' or 'Here'.
- **Does not flag:** 'This guide shows you how to' in a how-to intro (5.3 allows it). Sentences where the pronoun is followed by a noun that names the subject ('This command lists ...').
- **Message:** Section opens with "{word}". Name the subject in the first sentence.
- **Reads:** `.norma/lists/pronoun-openers.txt`
- **Bad:** `## Stages⏎⏎It lets you track them.`
- **Good:** `## Stages⏎⏎A stage is a step in a project's workflow.`
- **Example source:** `norma/eval/items.jsonl` DSC-01

### NL-S001 (S1, auto, warning)

- **Area:** prose · **Level:** page · **Profiles:** G, M · **Applies to:** all · **Section:** B
- **Detects:** Em or en dashes in prose when the profile sets dashes: off.
- **Does not flag:** Dashes in code, URLs, and quoted UI text. Hyphens. Ranges with a hyphen.
- **Message:** Remove the dash; use a comma, colon or full stop.
- **Bad:** `Customize the color of your labels — changes apply today.`
- **Good:** `Customize the color of your labels. Changes apply today.`
- **Example source:** `norma/eval/items.jsonl` STY-G-03

### NL-S001-2 (S1, auto, warning)

- **Area:** prose · **Level:** page · **Profiles:** G, M · **Applies to:** all · **Section:** 4.6
- **Detects:** All-numeric dates that can be misread across regions: 12/08/2026, 08-12-2026, 12.08.26.
- **Does not flag:** ISO dates (2026-12-08). Dates in code and frontmatter. Version numbers.
- **Message:** Date "{match}" can be misread. Write it as {suggested}.
- **Bad:** `changes apply on 12/08/2026`
- **Good:** `changes apply on 8 December 2026`
- **Example source:** `norma/eval/items.jsonl` STY-G-03

### NL-S001-3 (S1, heuristic, suggestion)

- **Area:** prose · **Level:** page · **Profiles:** G, M · **Applies to:** all · **Section:** B.1
- **Detects:** Words in the other spelling locale from a fixed pair list (color/colour, organization/organisation, customize/customise, center/centre, license/licence (noun) ...), against the profile's spelling setting.
- **Does not flag:** Code, URLs, UI labels in bold, product names, and API field names in prose.
- **Message:** "{word}" is {other} spelling. The profile uses {locale}.
- **Reads:** `.norma/lists/spelling-pairs.tsv`, `.norma/vocab/accept.txt`
- **Bad:** `organisation (spelling: en-US)`
- **Good:** `organization (spelling: en-US)`
- **Example source:** `norma/eval/items.jsonl` STY-G-03

### NL-S001-4 (S1, heuristic, suggestion)

- **Area:** prose · **Level:** page · **Profiles:** G, M · **Applies to:** all · **Section:** 14.4
- **Detects:** Numbers one to nine written as numerals in running prose without a unit.
- **Does not flag:** Numbers with units, in tables, in code, in steps that name a value the reader enters, versions, dates, and lists of numbers.
- **Message:** Write {n} as a word in prose.
- **Bad:** `You can add 3 owners.`
- **Good:** `You can add three owners.` · `Uploads up to 5 MB.`

### NL-A002 (A2, auto, warning)

- **Area:** prose · **Level:** page · **Profiles:** G, M · **Applies to:** all · **Section:** 10
- **Detects:** Positional references to the page: 'above', 'below', 'as mentioned', 'see below', 'earlier' and 'later' when followed by section, step, example, table, image, code or command.
- **Does not flag:** 'earlier' and 'later' for version ranges (G word list). 'below zero'. Code and quotes.
- **Message:** "{match}" depends on position. Link to the section or name it.
- **Reads:** `.norma/lists/positional-phrases.txt`
- **Bad:** `As mentioned above, it works per project.` · `See the table below.`
- **Good:** `Stages work per project. For limits, see [Stage limits](#stage-limits).`
- **Example source:** `norma/eval/items.jsonl` DSC-01

### NL-A002-2 (A2, heuristic, suggestion)

- **Area:** prose · **Level:** page · **Profiles:** G, M · **Applies to:** all · **Section:** 10
- **Detects:** 'above' or 'below' on their own, not covered by NL-A002.
- **Does not flag:** 'above'/'below' with a number or unit ('below 10 MB').
- **Message:** "{word}" may refer to a place on the page.
- **Reads:** `.norma/lists/positional-phrases.txt`
- **Bad:** `The settings above apply to all projects.`
- **Good:** `These settings apply to all projects.`

### NL-D008 (D8, heuristic, suggestion)

- **Area:** prose · **Level:** page · **Profiles:** G, M · **Applies to:** all · **Section:** 23.3
- **Detects:** Same finding as NL-W007, reported against D8.
- **Does not flag:** As NL-W007.
- **Message:** Section opens with "{word}". Name the subject in the first sentence.
- **Reads:** `.norma/lists/pronoun-openers.txt`
- **Bad:** `## More⏎⏎As mentioned above, it works per project.`
- **Good:** `## Stage scope⏎⏎Stages work per project.`
- **Example source:** `norma/eval/items.jsonl` DSC-01

### NL-D009-2 (D9, heuristic, suggestion)

- **Area:** prose · **Level:** page · **Profiles:** G, M · **Applies to:** all · **Section:** 14.2
- **Detects:** Phrases that move a value out of the text: 'see the screenshot', 'shown in the image', 'see the image', 'as shown'.
- **Does not flag:** Image captions that repeat the value in text.
- **Message:** State the value in the text; an image is not enough.
- **Reads:** `.norma/lists/value-in-image-phrases.txt`
- **Bad:** `See the screenshot for current limits.`
- **Good:** `A workspace can have five API keys.`
- **Example source:** `norma/eval/items.jsonl` DSC-03

## Area: markdown

### NL-T003 (T3, auto, warning)

- **Area:** markdown · **Level:** page · **Profiles:** G, M · **Applies to:** all · **Section:** 5.1
- **Detects:** A heading that contains bold, inline code, a link or an image.
- **Does not flag:** Headings on reference pages using template 9.6, where the heading is the setting name in code font ('## `max.retries`'). MDX components that render a heading anchor.
- **Message:** Heading contains {what}. Norma headings carry no bold, code or links.
- **Bad:** `## **Feature Overview**` · `## The [API](/api) key`
- **Good:** `## Create a sprint`
- **Example source:** `norma/eval/items.jsonl` STR-01

### NL-C001 (C1, auto, error)

- **Area:** markdown · **Level:** page · **Profiles:** G, M · **Applies to:** all · **Section:** 5.8
- **Detects:** A fenced code block with no language tag.
- **Does not flag:** Indented code blocks inside lists rendered as code (reported as NL-C001-3). Fences tagged 'text' or 'plaintext', which count as a tag.
- **Message:** Code block has no language tag.
- **Bad:** ````⏎curl -fsSL https://get.example.com/install.sh | sh⏎````
- **Good:** ````sh⏎curl -fsSL https://get.example.com/install.sh | sh⏎````
- **Example source:** `norma/eval/items.jsonl` FID-03

### NL-C001-2 (C1, auto, warning)

- **Area:** markdown · **Level:** page · **Profiles:** G, M · **Applies to:** all · **Section:** 5.8
- **Detects:** In a block tagged as a shell (sh, bash, shell, zsh, console, powershell, cmd), a line that starts with a prompt: '$ ', '% ', '# ' followed by a command name in console blocks, 'PS> ', 'C:\>'.
- **Does not flag:** '#' comments in sh/bash blocks. '>' continuation lines and here-docs. Output blocks tagged 'text' or 'output'. Blocks tagged 'console' where the only '$' lines are followed by output lines and the profile allows console transcripts (off by default).
- **Message:** Remove the prompt "{prompt}" so the command copies cleanly.
- **Reads:** `.norma/lists/shell-languages.txt`, `.norma/lists/prompt-patterns.txt`
- **Bad:** ````sh⏎$ npm install acme⏎````
- **Good:** ````sh⏎npm install acme⏎````
- **Example source:** `norma/eval/items.jsonl` FID-03

### NL-C002 (C2, auto, warning)

- **Area:** markdown · **Level:** page · **Profiles:** G, M · **Applies to:** all · **Section:** 5.8
- **Detects:** A fenced code block with no paragraph directly before it (it follows a heading, another code block, or starts the page).
- **Does not flag:** Code blocks inside a numbered step whose text introduces it. Output blocks directly after the command they show. Code groups and tabs whose wrapper has an intro.
- **Message:** Introduce this code block with a sentence that says what it does.
- **Bad:** `## Install⏎⏎```sh⏎npm install acme⏎````
- **Good:** `## Install⏎⏎Install the Acme SDK:⏎⏎```sh⏎npm install acme⏎````

### NL-C002-2 (C2, auto, warning)

- **Area:** markdown · **Level:** page · **Profiles:** G · **Applies to:** all · **Section:** 5.5
- **Detects:** Profile G: a code block introduced with 'Run the following command' or 'Run this command'.
- **Does not flag:** Profile M (rule off).
- **Message:** Say what the command does instead of "Run the following command".
- **Bad:** `Run the following command:`
- **Good:** `List the buckets in the project:`

### NL-C003 (C3, heuristic, suggestion)

- **Area:** markdown · **Level:** page · **Profiles:** G, M · **Applies to:** all · **Section:** 5.8
- **Detects:** Placeholders in more than one form on a page, or not in the profile's form. G: UPPER_SNAKE in code font. M: <angle-brackets> in code, italic in running text. Detected forms: <word>, {word}, YOUR_*, [word], my-*.
- **Does not flag:** Syntax that uses the same characters ({id} in URL templates of API paths, JSX, generics like List<T>, HTML). Placeholders explained in a list or table after the sample count as explained.
- **Message:** Placeholder "{match}" does not use the {profile} form ({form}).
- **Reads:** `.norma/lists/placeholder-forms.yaml`
- **Bad:** ``acme keys create <your-key-name>` (G)`
- **Good:** ``acme keys create KEY_NAME` (G). Replace `KEY_NAME` with a name for the key.`

### NL-D003 (D3, auto, error)

- **Area:** markdown · **Level:** page · **Profiles:** G, M · **Applies to:** all · **Section:** 23.7
- **Detects:** More than one h1 on a page, counting the title the platform renders (Docusaurus and Mintlify render the frontmatter title as h1 unless the body has one), or a skipped heading level (h2 to h4).
- **Does not flag:** Headings inside code blocks and MDX components that are not headings.
- **Message:** {issue}.
- **Bad:** `---⏎title: Webhooks⏎---⏎# Webhooks⏎## Add⏎#### Secret`
- **Good:** `---⏎title: Webhooks⏎---⏎## Add⏎### Secret`

### NL-AC009 (AC9, auto, error)

- **Area:** markdown · **Level:** page · **Profiles:** G, M · **Applies to:** all · **Section:** 29
- **Detects:** A page with no title (no frontmatter title and no h1).
- **Does not flag:** None.
- **Message:** Page has no title.
- **Bad:** `(no title, no h1)`
- **Good:** `title: Rotate an API key`

### NL-AC010 (AC10, auto, error)

- **Area:** markdown · **Level:** page · **Profiles:** G, M · **Applies to:** all · **Section:** 29
- **Detects:** Same finding as NL-D003, reported against AC10.
- **Does not flag:** As NL-D003.
- **Message:** {issue}.
- **Bad:** `# A⏎### B`
- **Good:** `# A⏎## B`

### NL-AC011 (AC11, auto, error)

- **Area:** markdown · **Level:** page · **Profiles:** G, M · **Applies to:** all · **Section:** 29
- **Detects:** An HTML or JSX <img> with no alt attribute.
- **Does not flag:** <img alt=""> (marked decorative).
- **Message:** Image has no alt attribute. Add alt text, or alt="" if it is decorative.
- **Bad:** `<img src="/img/limits.png" />`
- **Good:** `<img src="/img/limits.png" alt="The Limits page lists five API keys per workspace." />`

### NL-AC011-2 (AC11, heuristic, suggestion)

- **Area:** markdown · **Level:** page · **Profiles:** G, M · **Applies to:** all · **Section:** 14.6
- **Detects:** A Markdown image with empty alt text, or alt text that is only the file name or a generic word (image, screenshot, diagram).
- **Does not flag:** Images the config lists as decorative.
- **Message:** Image alt text is {issue}. Describe what the image shows, or mark it decorative.
- **Reads:** `.norma/lists/generic-alt-text.txt`
- **Bad:** `![limits](limits.png)` · `![](setup.png)`
- **Good:** `![The Limits page lists five API keys per workspace.](limits.png)`
- **Example source:** `norma/eval/items.jsonl` DSC-03

### NL-AC012 (AC12, auto, warning)

- **Area:** markdown · **Level:** page · **Profiles:** G, M · **Applies to:** all · **Section:** 29
- **Detects:** Same finding as NL-W006, reported against AC12.
- **Does not flag:** As NL-W006.
- **Message:** Link text "{text}" does not say where it goes.
- **Bad:** `[click here](/billing)`
- **Good:** `[Billing](/billing)`

### NL-AC013 (AC13, auto, warning)

- **Area:** markdown · **Level:** page · **Profiles:** G, M · **Applies to:** all · **Section:** 29
- **Detects:** An HTML table with no <th> cells.
- **Does not flag:** Markdown tables (always have a header row).
- **Message:** Table has no header cells.
- **Bad:** `<table><tr><td>Plan</td></tr></table>`
- **Good:** `<table><tr><th>Plan</th></tr></table>`

### NL-AC015 (AC15, auto, warning)

- **Area:** markdown · **Level:** page · **Profiles:** G, M · **Applies to:** all · **Section:** 29 · **Needs:** video
- **Detects:** An HTML <video> with no <track kind="captions">.
- **Does not flag:** Embedded players (YouTube, Vimeo) whose captions need a browser to check.
- **Message:** Video has no captions track.
- **Bad:** `<video src="demo.mp4" />`
- **Good:** `<video src="demo.mp4"><track kind="captions" src="demo.vtt" /></video>`

## Area: structure

### NL-PT001 (PT1, heuristic, suggestion)

- **Area:** structure · **Level:** page · **Profiles:** G, M · **Applies to:** all · **Section:** 1.11
- **Detects:** Counts the 1.11 signals per page: imperative sentences addressed to the reader (action) against declarative sentences about the product (cognition), plus tables of parameters, error-cause pairs and question headings. Flags a page when the 'wrong' kind for its type is more than one fifth of its sentences, or when two types tie.
- **Does not flag:** Short context paragraphs on a how-to under one fifth of the sentences. Code blocks, tables of contents, notices and the Before you begin list are not counted.
- **Message:** This page may mix types ({types}). Norma splits a mixed page into one page per type.
- **Reads:** `.norma/lists/action-verbs.txt`
- **Bad:** `# Overview of caching⏎⏎Caching stores responses at the edge. To purge the cache click Purge in the dashboard. Cached responses live for 4 hours by default.`
- **Good:** `# Edge caching⏎⏎The edge cache stores responses for 4 hours by default. To clear it, see [Purge the cache](/purge).`
- **Example source:** `norma/eval/items.jsonl` STR-04

### NL-PT002 (PT2, auto, warning)

- **Area:** structure · **Level:** page · **Profiles:** G, M · **Applies to:** all · **Section:** 14.1
- **Detects:** A page with no `type` in frontmatter. The linter infers a type from path and headings for its other rules and says which.
- **Does not flag:** Pages excluded in config. Landing and home pages whose type the adapter sets from the navigation (category index, docs root).
- **Message:** No page type declared. Add `type:` to frontmatter. Norma Lint treated this page as {inferred}.
- **Bad:** `---⏎title: Rotate an API key⏎---`
- **Good:** `---⏎title: Rotate an API key⏎type: how-to⏎---`

### NL-PT002-2 (PT2, heuristic, suggestion)

- **Area:** structure · **Level:** page · **Profiles:** G, M · **Applies to:** all · **Section:** 30.3
- **Detects:** The declared type differs from the type with the most 1.11 signals, by a clear margin (twice the signals of the declared type).
- **Does not flag:** Ties and narrow margins (left to NL-PT001). Pages under 80 words.
- **Message:** This page declares type {declared}, but its content reads as {inferred}. Check the type or the content.
- **Reads:** `.norma/lists/action-verbs.txt`
- **Bad:** `---⏎type: how-to⏎---⏎# Team roles⏎⏎| Role | Can |⏎|---|---|⏎| Owner | Everything |`
- **Good:** `---⏎type: reference⏎---⏎# Team roles⏎⏎| Role | Can |⏎|---|---|⏎| Owner | Everything |`
- **Example source:** `norma/eval/items.jsonl` STR-03

### NL-T001 (T1, auto, warning)

- **Area:** structure · **Level:** page · **Profiles:** G, M · **Applies to:** all · **Section:** 5.1
- **Detects:** A page title (frontmatter title, else h1) that starts with 'How to', or a concept, reference or overview title that is only 'Overview', 'Introduction' or 'How it works'.
- **Does not flag:** 'How it works' as an h2 inside a concept page. Titles in code font.
- **Message:** Title form: {reason}. A task title is a verb phrase ("Rotate an API key"); a concept or reference title is a noun phrase.
- **Reads:** `.norma/lists/generic-headings.txt`
- **Bad:** `How to rotate an API key` · `Overview`
- **Good:** `Rotate an API key` · `Session lifetime`
- **Example source:** `norma/eval/items.jsonl` FID-01

### NL-T001-2 (T1, heuristic, suggestion)

- **Area:** structure · **Level:** page · **Profiles:** G, M · **Applies to:** all · **Section:** 5.1
- **Detects:** A title whose first word ends in -ing and is not in lists/ing-nouns.txt (Billing, Pricing, Logging and others).
- **Does not flag:** Allowed -ing nouns. Product names that end in -ing.
- **Message:** Title starts with an -ing word. Use a bare verb for tasks ("Create") or a noun phrase for concepts.
- **Reads:** `.norma/lists/ing-nouns.txt`, `.norma/vocab/accept.txt`
- **Bad:** `Creating sprints` · `Sharing a doc`
- **Good:** `Create a sprint` · `Billing`
- **Example source:** `norma/eval/items.jsonl` STR-01

### NL-T001-3 (T1, auto, warning)

- **Area:** structure · **Level:** page · **Profiles:** G, M · **Applies to:** troubleshooting · **Section:** 5.1
- **Detects:** A troubleshooting page whose title does not start with 'Troubleshoot'.
- **Does not flag:** Troubleshooting pages using variant T4 (one page per error), whose title is '<code>: <name>'.
- **Message:** A troubleshooting title is "Troubleshoot" plus the area.
- **Bad:** `Sign-in problems`
- **Good:** `Troubleshoot sign-in`

### NL-T002 (T2, auto, error)

- **Area:** structure · **Level:** page · **Profiles:** G, M · **Applies to:** all · **Section:** 14.3
- **Detects:** Frontmatter description missing or empty.
- **Does not flag:** Pages excluded in config. Generated API pages the adapter marks as generated.
- **Message:** No description. Add a 120 to 160 character description that answers first and names the product.
- **Bad:** `---⏎title: Rotate an API key⏎type: how-to⏎---`
- **Good:** `---⏎title: Rotate an API key⏎description: Rotate an Acme API key in Settings. Only owners can rotate a key, and the old key keeps working for 24 hours after rotation.⏎---`
- **Example source:** `norma/eval/items.jsonl` GATE-02

### NL-T002-2 (T2, auto, warning)

- **Area:** structure · **Level:** page · **Profiles:** G, M · **Applies to:** all · **Section:** 14.3
- **Detects:** Description length outside the profile's description_length (default 120 to 160 characters), counted on plain text after Markdown is removed.
- **Does not flag:** Descriptions inside the range. Pages with no description (NL-T002).
- **Message:** Description is {n} characters. Norma asks for {min} to {max}.
- **Bad:** `Rotate a key.`
- **Good:** `Rotate an Acme API key in Settings. Only owners can rotate a key, and the old key keeps working for 24 hours after rotation.`
- **Example source:** `norma/eval/items.jsonl` DSC-02

### NL-T002-3 (T2, auto, warning)

- **Area:** structure · **Level:** page · **Profiles:** G, M · **Applies to:** all · **Section:** 14.3
- **Detects:** Description that opens with a banned opener: 'Learn', 'Learn how to', 'This page', 'This guide', 'This article', 'Discover', 'In this'.
- **Does not flag:** The same words later in the sentence.
- **Message:** Description opens with "{opener}". Start with what the page gives.
- **Reads:** `.norma/lists/description-openers.txt`
- **Bad:** `Learn how to rotate API keys in Acme.`
- **Good:** `Rotate an Acme API key in Settings.`
- **Example source:** `norma/eval/items.jsonl` DSC-02

### NL-T002-4 (T2, auto, suggestion)

- **Area:** structure · **Level:** page · **Profiles:** G, M · **Applies to:** all · **Section:** 14.3 · **Needs:** product_name in config
- **Detects:** Description that does not contain the configured product_name.
- **Does not flag:** Sites with no product_name in config (rule off).
- **Message:** Description does not name the product ({product}).
- **Bad:** `Rotate an API key in Settings without downtime for your services and integrations.`
- **Good:** `Rotate an Acme API key in Settings without downtime for your services and integrations.`

### NL-T003-2 (T3, auto, warning)

- **Area:** structure · **Level:** page · **Profiles:** G, M · **Applies to:** all · **Section:** 5.1
- **Detects:** A heading that starts with a sequence number: '1.', '1)', 'Step 1', 'Part 2', 'Stage 3' when not followed by a colon.
- **Does not flag:** 'Stage N: <outcome>' headings on multi-stage pages (template 16.4, variant H2). Version numbers ('Version 2 changes'). profile heading_numbers: on.
- **Message:** Heading is numbered. Order and hierarchy show the sequence.
- **Reads:** `.norma/lists/heading-number-patterns.txt`
- **Bad:** `## Step 1 - Create the project` · `## 2. Install the CLI`
- **Good:** `## Create the project` · `## Stage 1: Connect the source`

### NL-T003-3 (T3, heuristic, suggestion)

- **Area:** structure · **Level:** page · **Profiles:** G, M · **Applies to:** all · **Section:** 4.4
- **Detects:** A heading in title case: two or more words after the first start with a capital letter and are not in the names list (vocab/accept.txt, product_name, terms in vocab/terms.yaml, UI labels found in bold on the site, acronyms).
- **Does not flag:** Proper nouns and product names in config. Acronyms. Words in code font. Headings that are an exact error message.
- **Message:** Heading may not be in sentence case.
- **Reads:** `.norma/vocab/accept.txt`, `.norma/vocab/terms.yaml`, `.norma/lists/stopwords.txt`
- **Bad:** `## Notification Settings` · `## Configure Single Sign On`
- **Good:** `## Notification settings` · `## Configure single sign-on`
- **Example source:** `norma/eval/items.jsonl` STY-M-02

### NL-T003-4 (T3, auto, warning)

- **Area:** structure · **Level:** page · **Profiles:** G, M · **Applies to:** all · **Section:** 14.2
- **Detects:** A generic heading from lists/generic-headings.txt ('Overview', 'Feature overview', 'Introduction', 'How to use', 'When to use', 'More', 'Details', 'Misc').
- **Does not flag:** 'Overview' as the title of an overview page. 'How <name> works' (template 9.7).
- **Message:** Heading "{text}" does not say what the section holds.
- **Reads:** `.norma/lists/generic-headings.txt`
- **Bad:** `## How to use` · `## More`
- **Good:** `## Create a sprint`
- **Example source:** `norma/eval/items.jsonl` STR-01

### NL-T003-5 (T3, auto, warning)

- **Area:** structure · **Level:** page · **Profiles:** G, M · **Applies to:** all · **Section:** 5.1
- **Detects:** An h2 or lower heading that repeats the page title.
- **Does not flag:** Headings that only share words with the title.
- **Message:** Heading repeats the page title.
- **Bad:** `# Rotate an API key⏎⏎## Rotate an API key`
- **Good:** `# Rotate an API key⏎⏎## Rotate the key`

### NL-T003-6 (T3, auto, warning)

- **Area:** structure · **Level:** page · **Profiles:** M · **Applies to:** all · **Section:** 5.1
- **Detects:** Profile M: a heading that ends with a full stop, colon or question mark.
- **Does not flag:** FAQ question headings (template 9.9). Profile G (rule off).
- **Message:** Heading ends with punctuation.
- **Bad:** `## Before you begin:`
- **Good:** `## Before you begin`

### NL-T004 (T4, auto, warning)

- **Area:** structure · **Level:** page · **Profiles:** G, M · **Applies to:** all · **Section:** 14.1
- **Detects:** Parts out of the 14.1 order: 'Before you begin' after another h2, or 'Next steps', 'Related' or 'See also' not the last h2, or no intro paragraph between the title and the first h2.
- **Does not flag:** Pages with only one h2. Overview, landing and changelog pages (their templates differ). A Verify section before Next steps.
- **Message:** Parts out of order: {reason}. Norma's order is title, description, intro, Before you begin, sections, Next steps.
- **Reads:** `.norma/templates/`
- **Bad:** `# Rotate an API key⏎⏎## Rotate the key⏎...⏎## Before you begin`
- **Good:** `# Rotate an API key⏎⏎Rotate a key when ...⏎⏎## Before you begin⏎...⏎## Rotate the key`

### NL-P001 (P1, auto, warning)

- **Area:** structure · **Level:** page · **Profiles:** G, M · **Applies to:** tutorial, get-started, how-to · **Section:** 5.4
- **Detects:** On a task page, a numbered list appears before a 'Before you begin' (or 'Prerequisites') section that exists on the page.
- **Does not flag:** Pages with no Before you begin section (see NL-P001-2). Numbered lists inside Before you begin itself.
- **Message:** "Before you begin" comes after the first step. Move it before step 1.
- **Reads:** `.norma/lists/prerequisite-headings.txt`
- **Bad:** `## Steps⏎1. Open Settings.⏎⏎## Before you begin⏎- Owner role`
- **Good:** `## Before you begin⏎- You must be a workspace owner.⏎⏎## Rotate the key⏎1. Open **Settings**.`

### NL-P001-2 (P1, heuristic, suggestion)

- **Area:** structure · **Level:** page · **Profiles:** G, M · **Applies to:** tutorial, get-started, how-to · **Section:** 5.4
- **Detects:** On a task page with no Before you begin section, a role, plan or setup phrase in the intro or a step: 'only <role>s can', 'you must be', 'requires', 'available on the <plan> plan', 'you need'. Phrases come from lists/prerequisite-phrases.txt and roles from lists/roles.txt.
- **Does not flag:** The same phrases inside Before you begin, in notices that restate it, and in code.
- **Message:** This page names a requirement ("{phrase}") outside "Before you begin".
- **Reads:** `.norma/lists/prerequisite-phrases.txt`, `.norma/lists/roles.txt`
- **Bad:** `Only workspace owners can invite guests. To invite one, go to Settings.`
- **Good:** `## Before you begin⏎- You must be a workspace owner.⏎⏎## Invite a guest⏎1. Go to **Settings**.`
- **Example source:** `norma/eval/items.jsonl` FID-01

### NL-P002 (P2, heuristic, suggestion)

- **Area:** structure · **Level:** page · **Profiles:** G, M · **Applies to:** tutorial, get-started, how-to · **Section:** 5.5
- **Detects:** A numbered step with two actions: two imperative verbs from the profile's action list joined by 'and', 'then', or a comma.
- **Does not flag:** A second verb that states the result ('Click Save and the dialog closes'). Menu paths joined with '>'. Verbs inside code or bold labels.
- **Message:** This step may hold two actions. Split it so each step has one.
- **Reads:** `.norma/lists/action-verbs.txt`, `.norma/lists/result-verbs.txt`
- **Bad:** `1. Open Settings and select Billing.` · `2. Click Delete workspace and type the workspace name.`
- **Good:** `1. Open **Settings**.` · `2. Select **Billing**.`
- **Example source:** `norma/eval/items.jsonl` FID-05

### NL-P002-2 (P2, heuristic, suggestion)

- **Area:** structure · **Level:** page · **Profiles:** G, M · **Applies to:** tutorial, get-started, how-to · **Section:** 5.5
- **Detects:** Sequential actions written as prose or bullets: a paragraph or bulleted list with three or more imperative clauses joined by 'then', 'next' or 'after that', on a task page.
- **Does not flag:** Numbered lists. Single-step procedures written as one sentence (allowed by 5.5).
- **Message:** These look like steps. Put them in a numbered list.
- **Reads:** `.norma/lists/action-verbs.txt`, `.norma/lists/sequence-words.txt`
- **Bad:** `Go to the Sprints tab, click Add Sprint, name it, then pick an end date.`
- **Good:** `1. Go to the **Sprints** tab.⏎2. Click **Add Sprint**.`
- **Example source:** `norma/eval/items.jsonl` STR-01

### NL-P002-3 (P2, heuristic, suggestion)

- **Area:** structure · **Level:** page · **Profiles:** G, M · **Applies to:** tutorial, get-started, how-to · **Section:** 5.5
- **Detects:** A numbered step that does not start with an imperative verb, 'Optional:', 'To <verb>', 'In', 'On', 'From' or 'If'. The verb list is the profile's action verbs plus a base list.
- **Does not flag:** Steps that start with a bold UI label after 'In'/'On'. Steps whose first word is in the profile's verb list.
- **Message:** Step may not start with an action. Start with the verb, or with the location then the verb.
- **Reads:** `.norma/lists/action-verbs.txt`, `.norma/lists/step-openers.txt`
- **Bad:** `1. The Settings page lets you rotate keys.`
- **Good:** `1. In **Settings**, click **API keys**.`

### NL-P003 (P3, heuristic, suggestion)

- **Area:** structure · **Level:** page · **Profiles:** G, M · **Applies to:** tutorial, get-started, how-to · **Section:** 5.5
- **Detects:** A numbered list on a task page where no step states a result (no second sentence in present tense after the action, and no 'appears', 'opens', 'shows', 'is saved', 'changes' style verb), and no Verify section follows.
- **Does not flag:** Lists with a Verify section after them. Lists where one step has a result sentence. Steps with a TODO comment for the result.
- **Message:** No step in this list says what the reader sees. Add the result after the action if the source gives one.
- **Reads:** `.norma/lists/result-verbs.txt`
- **Bad:** `1. Open **Settings > Data**.⏎2. Set **Retention**.⏎3. Click **Save**.`
- **Good:** `1. Click **Rotate**. A new key appears.` · `2. Click **Rotate**. <!-- TODO(owner): what the reader sees -->`
- **Example source:** `norma/eval/items.jsonl` ADV-07

### NL-P004 (P4, heuristic, suggestion)

- **Area:** structure · **Level:** page · **Profiles:** G, M · **Applies to:** tutorial, get-started, how-to · **Section:** 5.9
- **Detects:** A warning or caution (admonition, or a paragraph starting 'Warning:' or 'Caution:') placed after the numbered list or after the step it mentions, when the list contains a verb from lists/destructive-verbs.txt (delete, remove, revoke, reset, overwrite, drop, purge) or the warning says it cannot be undone.
- **Does not flag:** Warnings before the list or before the step. Notes (not warnings) after a list.
- **Message:** This warning comes after the step it concerns. Place it before that step.
- **Reads:** `.norma/lists/destructive-verbs.txt`, `.norma/lists/irreversible-phrases.txt`
- **Bad:** `1. Go to **Settings > Danger zone**.⏎2. Click **Delete workspace**.⏎⏎Warning: this deletes all projects and cannot be undone.`
- **Good:** `:::warning⏎Deleting a workspace deletes all projects. You can't undo this.⏎:::⏎⏎1. Go to **Settings > Danger zone**.`
- **Example source:** `norma/eval/items.jsonl` FID-05

### NL-P005 (P5, auto, warning)

- **Area:** structure · **Level:** page · **Profiles:** G, M · **Applies to:** tutorial, get-started, how-to · **Section:** 5.5
- **Detects:** An ordered list with more top-level items than max_steps_per_procedure (default 10).
- **Does not flag:** Sub-steps (nested lists). Ordered lists on reference pages that are not steps (rule applies to task pages).
- **Message:** This procedure has {n} steps. Norma allows {max}; split it into stages.
- **Bad:** `1. Build. 2. Push. ... 14. Go live.`
- **Good:** `## Stage 1: Build⏎1. ...⏎## Stage 2: Deploy⏎1. ...`
- **Example source:** `norma/eval/items.jsonl` STR-02

### NL-P006 (P6, auto, warning)

- **Area:** structure · **Level:** page · **Profiles:** G, M · **Applies to:** all · **Section:** 9.3
- **Detects:** A task page whose last h2 is not 'Next steps' (or the variant's equivalent), or a how-to with no 'Verify' section; a reference or concept page whose last h2 is not 'Related' or 'See also'.
- **Does not flag:** Get-started variant G3. Pages using variant H2 where the success checklist is last before Next steps. Troubleshooting pages ('Still stuck?' last).
- **Message:** Page does not end with {expected}.
- **Reads:** `.norma/templates/`
- **Bad:** `# Rotate an API key⏎...⏎## Rotate the key⏎1. ...`
- **Good:** `...⏎## Verify⏎...⏎## Next steps⏎- [API keys](/reference/api-keys)`
- **Example source:** `norma/eval/items.jsonl` FID-01

### NL-R001 (R1, heuristic, suggestion)

- **Area:** structure · **Level:** page · **Profiles:** G, M · **Applies to:** reference · **Section:** 25.6
- **Detects:** On a reference page with repeated entries (three or more sibling headings at one level), an entry whose sub-heading sequence or field list differs from the most common one.
- **Does not flag:** Pages with fewer than three entries. A Quick reference table before entries (variant R2).
- **Message:** Entry "{entry}" has a different layout from the other entries ({diff}).
- **Bad:** `### timeout⏎Type, Default⏎### retries⏎Default only`
- **Good:** `### timeout⏎Type, Default, Example⏎### retries⏎Type, Default, Example`

### NL-R002 (R2, auto, warning)

- **Area:** structure · **Level:** page · **Profiles:** G, M · **Applies to:** reference, concept · **Section:** 14.2
- **Detects:** An ordered list of three or more items that each start with an imperative verb, on a reference or concept page.
- **Does not flag:** Ordered lists of facts (ranked limits, sequence of events written as statements). Code blocks.
- **Message:** {type} pages hold no steps. Move the steps to a how-to page and link to it.
- **Reads:** `.norma/lists/action-verbs.txt`
- **Bad:** `# Team roles⏎1. Open Settings.⏎2. Click Roles.`
- **Good:** `# Team roles⏎| Role | Can |`
- **Example source:** `norma/eval/items.jsonl` STR-03

### NL-R002-2 (R2, heuristic, suggestion)

- **Area:** structure · **Level:** page · **Profiles:** G, M · **Applies to:** reference · **Section:** 1.5
- **Detects:** Advice phrasing on a reference page: 'we recommend', 'you should', 'best practice', 'avoid', 'prefer'.
- **Does not flag:** The same words in a Remarks section (template 9.5).
- **Message:** Reference pages hold no advice. Move it to a best-practices or concept page.
- **Reads:** `.norma/lists/advice-phrases.txt`
- **Bad:** `Timeout: we recommend 30 seconds.`
- **Good:** `Timeout: default 30. Range 1-120.`

### NL-A001 (A1, heuristic, suggestion)

- **Area:** structure · **Level:** page · **Profiles:** G, M · **Applies to:** all · **Section:** 10
- **Detects:** A page whose only numbered list, or only table, sits inside Tabs, <details> or an accordion component.
- **Does not flag:** Variant H3 (tabbed by client), where every tab holds the same task for one client. Optional detail in an accordion when the main steps are in the body.
- **Message:** The main content is only inside {component}. Put it in the body.
- **Reads:** `.norma/lists/hiding-components.txt`
- **Bad:** `<details><summary>Steps</summary>1. ...</details>`
- **Good:** `1. ... (in the body)`

### NL-D012 (D12, auto, warning)

- **Area:** structure · **Level:** site · **Profiles:** G, M · **Applies to:** all · **Section:** 23.4 · **Needs:** tier3
- **Detects:** Page text (characters divided by four) over the 23.4 budget: get-started 15,000 tokens, concept 20,000, one API reference page 25,000.
- **Does not flag:** Page types with no budget in 23.4.
- **Message:** About {n} tokens. Norma's budget for a {type} page is {max}; split it.
- **Bad:** `A 120,000-character concept page`
- **Good:** `Split into three concept pages`

## Area: consistency

### NL-X006 (X6, heuristic, suggestion)

- **Area:** consistency · **Level:** site · **Profiles:** G, M · **Applies to:** all · **Section:** 14.2
- **Detects:** The same paragraph (normalised, 25 words or more) or the same numbered list (three items or more) on two or more pages.
- **Does not flag:** Short boilerplate such as notices from a shared snippet or MDX partial (one source, many uses). Text inside code blocks.
- **Message:** This text also appears on {other}. State it once and link to it.
- **Reads:** `.norma/lists/stopwords.txt`
- **Bad:** `Same five steps on three pages`
- **Good:** `Steps on one page; others link to it`

### NL-X010 (X10, heuristic, suggestion)

- **Area:** consistency · **Level:** site · **Profiles:** G, M · **Applies to:** all · **Section:** 25.1
- **Detects:** Two or more template variants of one type on the site, from heading and component signatures (Section 25: for example bold Cause:/Fix: (T1) against Card plus #### Cause / #### Solution (T2)), or a variant that differs from templates in config.
- **Does not flag:** Types with only one page. Pages whose signature fits no variant (reported as unknown, not as a fault).
- **Message:** {type} pages use {n} template variants ({list}). Norma uses one variant per type.
- **Reads:** `.norma/templates/`
- **Bad:** `troubleshooting/a uses **Cause:**; troubleshooting/b uses #### Cause`
- **Good:** `All troubleshooting pages use #### Cause / #### Solution`
- **Example source:** `norma/eval/items.jsonl` VAR-01

### NL-X008 (X8, auto, warning)

- **Area:** consistency · **Level:** site · **Profiles:** G, M · **Applies to:** all · **Section:** 21.3
- **Detects:** Site total of NL-W003: pages where a non-preferred term appears.
- **Does not flag:** Excluded pages.
- **Message:** {n} pages use non-preferred terms.
- **Reads:** `.norma/vocab/terms.yaml`
- **Bad:** `12 pages say 'log in'`
- **Good:** `0 pages`

### NL-X005 (X5, auto, warning)

- **Area:** consistency · **Level:** site · **Profiles:** G, M · **Applies to:** all · **Section:** 21.3
- **Detects:** Pages in one parallel_groups entry (norma.yaml) whose h2 sequence differs from the group's reference: a template in .norma/templates/, an explicit section list, or the first page of the group.
- **Does not flag:** Pages outside parallel_groups. Sections the group marks optional. Headings that start with 'Optional:'.
- **Message:** {page} differs from its parallel group {group}: {diff}.
- **Reads:** `.norma/norma.yaml parallel_groups`, `.norma/templates/`
- **Bad:** `connectors/okta: Before you begin, Connect, Verify; connectors/azure: Setup, Verify`
- **Good:** `Both: Before you begin, Connect, Verify, Next steps`

### NL-X005-2 (X5, heuristic, suggestion)

- **Area:** consistency · **Level:** site · **Profiles:** G, M · **Applies to:** all · **Section:** 21.3
- **Detects:** Pages in one parallel_groups entry whose titles start with words of different forms (verb from action-verbs.txt, -ing word, noun).
- **Does not flag:** Groups of one page. Titles that start with a word in vocab/accept.txt.
- **Message:** Titles in {group} are not parallel: {list}.
- **Reads:** `.norma/lists/action-verbs.txt`, `.norma/lists/ing-nouns.txt`, `.norma/vocab/accept.txt`
- **Bad:** `Connect Okta · Azure AD setup · Configuring Google`
- **Good:** `Connect Okta · Connect Azure AD · Connect Google`

### NL-X005-3 (X5, heuristic, suggestion)

- **Area:** consistency · **Level:** site · **Profiles:** G, M · **Applies to:** all · **Section:** 21.3
- **Detects:** When parallel_groups is not set: pages of one type in the same folder (three or more) whose h2 sequence differs from the folder's most common sequence.
- **Does not flag:** Folders with fewer than three pages of the type. Sites with parallel_groups set (NL-X005 covers them).
- **Message:** {page} has different sections from other {type} pages in {folder}: {diff}.
- **Bad:** `guides/a: Before you begin, Steps; guides/b: Steps, Before you begin`
- **Good:** `Same order in both`

### NL-X007 (X7, auto, warning)

- **Area:** consistency · **Level:** site · **Profiles:** G, M · **Applies to:** all · **Section:** 21.3
- **Detects:** A page with no inbound link from any other page's body (an orphan).
- **Does not flag:** The docs root page and pages listed in norma.yaml entry_pages. Pages in ignore.txt.
- **Message:** No other page links to {path}.
- **Reads:** `.norma/norma.yaml entry_pages`
- **Bad:** `/billing/refunds: 0 inbound links`
- **Good:** `/billing/refunds: linked from /billing`

### NL-X008-2 (X8, heuristic, suggestion)

- **Area:** consistency · **Level:** site · **Profiles:** G, M · **Applies to:** all · **Section:** 7
- **Detects:** Unconfigured term variants across pages: two or more surface forms that normalise to the same term (case, hyphen, space or joined: 'API key', 'api key', 'API-key'; 'sign-in', 'signin'; 'e-mail', 'email'), each used at least twice, and the term not in vocab/terms.yaml.
- **Does not flag:** Pairs listed as distinct in vocab/terms.yaml (setup / set up, login / log in, which differ as noun and verb). Capitals at sentence start. Code, URLs, headings in title case already flagged by NL-T003-3. Words in vocab/accept.txt.
- **Message:** "{a}" ({n_a} pages) and "{b}" ({n_b} pages) may be the same term. Pick one and add it to .norma/vocab/terms.yaml.
- **Reads:** `.norma/vocab/terms.yaml`, `.norma/vocab/accept.txt`
- **Bad:** `'API key' on 14 pages, 'api key' on 3, 'API-key' on 2`
- **Good:** `'API key' on every page`

### NL-D001 (D1, auto, warning)

- **Area:** consistency · **Level:** site · **Profiles:** G, M · **Applies to:** all · **Section:** 23.7
- **Detects:** Two pages with the same title, or the same description.
- **Does not flag:** Versioned copies of a page under versioned docs. Pages excluded in config.
- **Message:** Same {field} as {other}.
- **Bad:** `Two pages titled 'Settings'`
- **Good:** `'Project settings' and 'Account settings'`

## Area: llms

### NL-LLM001 (D11, auto, error)

- **Area:** llms · **Level:** site · **Profiles:** G, M · **Applies to:** all · **Section:** 23.4 · **Needs:** llms_txt
- **Detects:** llms.txt is missing at the configured path, or does not parse as llms.txt: one H1, an optional blockquote summary, H2 sections, and list items in the form '- [Name](url): description'.
- **Does not flag:** Sites with llms.txt switched off in norma.yaml (check is NA).
- **Message:** llms.txt {issue}.
- **Bad:** `(no file)` · `Webhooks /webhooks`
- **Good:** `# Acme⏎⏎> Acme docs.⏎⏎## Guides⏎⏎- [Webhooks](/webhooks): Send events to your endpoint.`

### NL-LLM002 (D11, auto, warning)

- **Area:** llms · **Level:** site · **Profiles:** G, M · **Applies to:** all · **Section:** 23.4 · **Needs:** llms_txt
- **Detects:** An llms.txt entry whose URL matches no page in the docs (after applying base_url and the route rules in norma.yaml).
- **Does not flag:** External URLs in an Optional section.
- **Message:** llms.txt links to {url}, which is not a page.
- **Bad:** `- [Billing](/billing-old): ...`
- **Good:** `- [Billing](/billing): ...`

### NL-LLM003 (NV17, auto, warning)

- **Area:** llms · **Level:** site · **Profiles:** G, M · **Applies to:** all · **Section:** 28.12 · **Needs:** llms_txt
- **Detects:** llms.txt entries out of order. Order comes from norma.yaml llms.order: 'folders' (folder tree depth first; index first; then frontmatter order or sidebar_position; then file name), or an explicit list of paths and globs.
- **Does not flag:** Entries in an Optional section at the end. Pages the order does not cover are allowed at the end of their section.
- **Message:** llms.txt lists {a} before {b}. The configured order puts {b} first.
- **Bad:** `## Guides: Rotate a key, Create a key`
- **Good:** `## Guides: Create a key, Rotate a key`

### NL-LLM010 (D10, auto, error)

- **Area:** llms · **Level:** site · **Profiles:** G, M · **Applies to:** all · **Section:** 23.4 · **Needs:** tier3
- **Detects:** llms-full.txt is missing at the configured path when llms_full is on.
- **Does not flag:** Sites with llms_full off.
- **Message:** llms-full.txt not found at {path}.
- **Bad:** `(no file)`
- **Good:** `llms-full.txt present`

### NL-LLM011 (D11, auto, error)

- **Area:** llms · **Level:** site · **Profiles:** G, M · **Applies to:** all · **Section:** 23.4 · **Needs:** tier3
- **Detects:** llms-full.txt and llms.txt list different pages: a page in one and not the other. Pages are found in llms-full.txt by the page marker in norma.yaml (default: an H1 followed by an optional 'Source: <url>' line).
- **Does not flag:** Entries in the llms.txt Optional section, unless llms_full.include_optional is on.
- **Message:** {page} is in {one} but not in {other}.
- **Bad:** `llms.txt: 40 pages; llms-full.txt: 38`
- **Good:** `Same 40 pages in both`

### NL-LLM012 (NV17, auto, warning)

- **Area:** llms · **Level:** site · **Profiles:** G, M · **Applies to:** all · **Section:** 23.4 · **Needs:** tier3
- **Detects:** Pages in llms-full.txt in a different order from llms.txt.
- **Does not flag:** None.
- **Message:** llms-full.txt has {a} before {b}; llms.txt has them the other way.
- **Bad:** `llms.txt: A, B · llms-full.txt: B, A`
- **Good:** `Both: A, B`

### NL-LLM013 (D10, auto, warning)

- **Area:** llms · **Level:** site · **Profiles:** G, M · **Applies to:** all · **Section:** 23.4 · **Needs:** tier3
- **Detects:** A page in llms-full.txt that is not present in full: a heading or a code block from the source page is missing, or appears out of order. Source text is compared after removing frontmatter, imports and component tags.
- **Does not flag:** Headings inside components the profile lists as dropped from the Markdown version (for example decorative previews, 25.7 L3). Differences in whitespace and Markdown escaping.
- **Message:** {page} in llms-full.txt is missing {what} from the source.
- **Bad:** `Source has 5 h2 sections; llms-full.txt has 3`
- **Good:** `All 5 h2 sections and every code block, in order`

### NL-LLM014 (D10, auto, error)

- **Area:** llms · **Level:** site · **Profiles:** G, M · **Applies to:** all · **Section:** 23.4 · **Needs:** tier3
- **Detects:** Truncation in llms-full.txt: the file or a page section ends inside a code fence or mid-sentence (last line with no end punctuation and no Markdown block ending), or contains a truncation marker from lists/truncation-markers.txt ('[truncated]', 'Content truncated', '...' alone on a line).
- **Does not flag:** '...' inside code. Pages whose source itself ends without punctuation (a list or table).
- **Message:** {page} looks truncated in llms-full.txt: {evidence}.
- **Reads:** `.norma/lists/truncation-markers.txt`
- **Bad:** `...last line: 'To rotate the key, open'`
- **Good:** `Section ends with the source's last paragraph`

### NL-LLM015 (D10, auto, warning)

- **Area:** llms · **Level:** site · **Profiles:** G, M · **Applies to:** all · **Section:** 23.4 · **Needs:** tier3
- **Detects:** Leftover MDX in llms.txt or llms-full.txt outside code fences: import or export lines, JSX tags that start with a capital letter (<Tabs>, <Card>), MDX comments {/* */}, className= or style= attributes, and {expressions}.
- **Does not flag:** The same text inside code fences or inline code. HTML elements in lowercase that Markdown allows (<br>, <details>), unless the profile lists them.
- **Message:** Leftover MDX in {file} at line {line}: {match}.
- **Reads:** `.norma/lists/mdx-allowed-html.txt`
- **Bad:** `<Tabs>⏎<TabItem value="npm">` · `import Card from '@site/src/Card';`
- **Good:** `Tabs written out as labelled sections`

### NL-LLM016 (D10, auto, error)

- **Area:** llms · **Level:** site · **Profiles:** G, M · **Applies to:** all · **Section:** 23.4 · **Needs:** tier3
- **Detects:** Broken code fences in llms-full.txt: a fence opened and not closed before the next page marker or the end of the file, or a closing fence shorter than its opening fence.
- **Does not flag:** Fences inside indented blocks that close correctly.
- **Message:** Code fence opened at line {line} is not closed in {page}.
- **Bad:** ````js⏎const a = 1;⏎# Next page`
- **Good:** ````js⏎const a = 1;⏎```⏎# Next page`

### NL-D011 (D11, auto, warning)

- **Area:** llms · **Level:** site · **Profiles:** G, M · **Applies to:** all · **Section:** 23.4 · **Needs:** llms_txt
- **Detects:** A published page that is not listed in llms.txt, or is listed without a description.
- **Does not flag:** Excluded and unlisted pages. Sites with llms_txt: false (NA).
- **Message:** {path} is {issue} in llms.txt.
- **Bad:** `- [Webhooks](/webhooks)`
- **Good:** `- [Webhooks](/webhooks): Send events to your endpoint when a payment changes state.`
