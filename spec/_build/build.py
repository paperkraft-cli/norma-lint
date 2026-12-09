"""Builds spec/rules.yaml and spec/rules.md from classify.py and rules.py.

Run: python3 -I spec/_build/build.py   (from the repository root)
Fails if a check is missing, a rule points at an unknown check, or an auto/heuristic
check has no rule.
"""
import collections
import json
import pathlib
import sys

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from classify import CLASS, section_for  # noqa: E402
from rules import RULES  # noqa: E402
from scope import AREAS, USES, FREE_CLASS_OVERRIDE, area, is_paid  # noqa: E402

ROOT = HERE.parent.parent
REG = json.loads((ROOT / "norma/tools/checks.json").read_text())["checks"]

VAGUE_PAID_IDX = {1, 2, 6, 7, 8, 9, 10, 25, 26, 27, 28, 30}

VAGUE = [
    ("NV8, 28.6 rule 3", "\"more than about seven items\" and \"a natural order\". No exact number, and only alphabetical order is named.", "NL-NV008-2 uses more than 7 and treats alphabetical or explicit position as natural order, as a suggestion."),
    ("LY16, 27.4", "\"more than about 25 entries at one level, or longer than two screens\". Screens depend on rendering.", "Count only, over 25, suggestion."),
    ("T2, D1", "\"Answer first\" has no test.", "Not linted."),
    ("T3, AC10", "Headings that \"say something\" or \"describe their section\".", "Only a fixed list of generic headings is linted (NL-T003-4). Is that list right?"),
    ("T3, 4.4", "Sentence case versus proper nouns. Norma says match the UI's capitalisation, which the linter can't see.", "Suggestion only, with a names list from config and bold labels on the site."),
    ("NV18, 28.6 rule 18", "\"Key word\" is not defined: plurals, stems (\"Start\" against \"Get started\"), acronyms. \"Made-up name\" has no test.", "Any shared content word after stopwords and plural -s; Get started exempt. Made-up names not linted."),
    ("NV12, 28.6 rule 10", "\"A shortened form\" of the title is not defined.", "Label words must be a subset of title words; suggestion."),
    ("NV9 against 28.6 rule 5 and 27.4", "Your brief says every sidebar group with child pages needs a landing page. Norma says every area does, and allows a group label with no page.", "Applied to top-level areas only. Please confirm."),
    ("NV8 and LY7, 27.4", "Does a navbar tab count as a level? Is a non-link group label a level? 27.4 counts \"group, page, child page\".", "Levels counted inside one sidebar, with group labels counted. Navbar tabs not counted."),
    ("NV10, 28.6 rule 7", "\"Pages marked as deliberately unlisted\": no marker is named. \"Legal notices\": no list.", "Treat unlisted: true, draft: true and config legal/exclude paths as unlisted."),
    ("P1, 5.4", "\"Roles, plan and setup\" has no vocabulary.", "A default phrase list plus roles from config; suggestion when there is no Before you begin section."),
    ("P2, 5.5", "\"One action\", \"imperative\" and \"location first\" need grammar. No word list in Norma.", "A base verb list plus profile UI verbs; suggestion."),
    ("P3", "\"Wherever the source provides one\": a linter has no source.", "Flags a list with no result in any step and no Verify section; suggestion."),
    ("P4", "\"Risky step\" is not defined.", "Destructive verbs list plus warnings that say they can't be undone."),
    ("C1", "\"File label where it applies\": which blocks belong to a file.", "Not linted."),
    ("C3", "What counts as a placeholder, and what \"explained\" means.", "Mixed forms and wrong form are flagged as suggestions; explanation not checked."),
    ("W4, C quick card 22, 14.4", "\"new\", \"will\", \"should\", \"may\", \"once\", \"since\" are banned but have many valid uses (\"create a new key\"). 14.4 allows \"lets you\" once per page and \"ensure\" under Before you begin.", "Split: unambiguous words warn (NL-W004); these suggest (NL-W004-2) with the 14.4 exceptions coded."),
    ("W4, 3.2", "\"Praise\" has no full list. Only M lists powerful, seamless, robust, simple, easy.", "A short fixed list; please extend or approve it."),
    ("W5, 4.3", "Which text counts as a sentence: list items, table cells, notices? Is the median per page or per section?", "Prose paragraphs, list items with a verb and four or more words, and notices; median per page."),
    ("S1, 14.4", "\"Zero to nine in words\" has exceptions Norma lists only in part (units, tables, code).", "Suggestion only, with steps, versions and dates also excluded."),
    ("W7, D8", "\"Names its subject\" beyond the \"It\" and \"This\" openers.", "Only the pronoun openers are linted."),
    ("PT1, 1.11", "\"More than about one fifth the wrong kind\": counted by sentences, words or blocks? Which blocks count?", "Counted by sentences in prose and list items; suggestion."),
    ("D12, 23.4", "Budgets name \"quickstart\", \"concept\" and \"one API reference page\". Is quickstart the get-started type? Other types have no budget.", "get-started = quickstart; other types NA."),
    ("A2 against G word list", "A2 bans \"earlier\"; the G word list allows \"earlier\" and \"later\" for version ranges.", "Only flagged when followed by section, step, example, table, image, code or command."),
    ("OP2, D9", "\"Shows a last-updated date\" is about the rendered page. Is the platform setting acceptable evidence?", "Platform setting or frontmatter counts as evidence; rendering not checked."),
    ("OP3, 24.4", "Review intervals exist only for get_started, how_to and concept in the profile template.", "Other types are not counted."),
    ("OP4, 14.7", "\"A linter with the style profile\": does norma-lint count, and how is the profile proven?", "Any prose linter in CI is reported for review."),
    ("OP7", "\"The product's last release cycle\" is not in any file.", "Off unless release_cycle_days is set in config."),
    ("X6", "\"No fact is stated on two pages\": what is a fact.", "Repeated paragraphs of 25+ words and repeated step lists; suggestion."),
    ("TF1, TF2, 33.4", "\"Verb phrase\" and \"grammatical form\" need a part-of-speech list.", "A fixed verb list ships with the profiles."),
    ("Page types, Section 1 and 2.4", "Your brief lists glossary and landing as types. 2.4's frontmatter lists configuration, not glossary or landing. checks.json's eval uses mixed.", "Accept all of them; landing and glossary use the overview and reference rules. Please confirm."),
]

MAPPING_NOTES = [
    "Code blocks declare a language: your brief maps this to C3. In Norma it is C1 (C3 is placeholders). Spec uses C1.",
    "Sentence over 25 words: your brief says RD3. There is no RD3 in checks.json. Spec uses W5.",
    "Numbered list with no result statement: your brief says P4. P4 is warning placement; results are P3. Spec uses P3.",
    "No headings with numbers is listed as profile G only. T3 is shared by both profiles in Gate B, so the spec applies it to G and M, with heading_numbers: on turning it off.",
    "Last-updated date \"where the profile requires it\": the Norma profile has no such setting; OP2 asks for it on every page. Spec checks every page.",
    "checks.json in the v1.6 zip says standard_version 1.5. The changelog says checks and weights are unchanged in 1.6, so this is a label only.",
    "D3, AC10, AC11 and AC12 are site-level in checks.json, scored across sampled pages. The rules run per page; the score output aggregates them (30.5).",
    "Gate A I6 (the page parses) is not in checks.json. The engine reports parse failures as NL-I006 (error, exit 2 on unreadable config only). Please confirm you want it.",
]



def q(s):
    return json.dumps(s, ensure_ascii=False)


def rule_yaml(r, extra=True):
    out = [f"  - id: {r['id']}", f"    norma_check: {r['norma_check']}"]
    if extra:
        out.append(f"    area: {area(r['id'])}")
    for k in ("level", "class", "severity"):
        out.append(f"    {k}: {r[k]}")
    out.append(f"    profiles: [{', '.join(r['profiles'])}]")
    out.append(f"    applies_to: [{', '.join(r['applies_to'])}]")
    for k in ("detects", "does_not_flag", "message"):
        out.append(f"    {k}: {q(r[k])}")
    out.append(f"    section: {q(r['section'] or section_for(r['norma_check']))}")
    if r["needs"]:
        out.append(f"    needs: {q(r['needs'])}")
    if extra and USES.get(r["id"]):
        out.append(f"    uses: [{', '.join(q('.norma/' + u) for u in USES[r['id']])}]")
    if r["source"]:
        out.append(f"    example_source: {q('norma/eval/items.jsonl ' + r['source'])}")
    out.append("    examples:")
    out.append(f"      bad: [{', '.join(q(x) for x in r['examples']['bad'])}]")
    out.append(f"      good: [{', '.join(q(x) for x in r['examples']['good'])}]")
    return out


def rule_md(r, free=True):
    sec = r['section'] or section_for(r['norma_check'])
    meta = f"- **Level:** {r['level']} · **Profiles:** {', '.join(r['profiles'])} · **Applies to:** {', '.join(r['applies_to'])} · **Section:** {sec}"
    if free:
        meta = f"- **Area:** {area(r['id'])} · " + meta[2:]
    if r['needs']:
        meta += f" · **Needs:** {r['needs']}"
    md = [f"### {r['id']} ({r['norma_check']}, {r['class']}, {r['severity']})", "", meta,
          f"- **Detects:** {r['detects']}", f"- **Does not flag:** {r['does_not_flag']}",
          f"- **Message:** {r['message']}"]
    if free and USES.get(r['id']):
        md.append("- **Reads:** " + ", ".join(f"`.norma/{u}`" for u in USES[r['id']]))
    md += ["- **Bad:** " + " · ".join(f"`{x}`".replace("\n", "⏎") for x in r['examples']['bad']),
           "- **Good:** " + " · ".join(f"`{x}`".replace("\n", "⏎") for x in r['examples']['good'])]
    if r["source"]:
        md.append(f"- **Example source:** `norma/eval/items.jsonl` {r['source']}")
    return md + [""]


def main():
    missing = set(REG) - set(CLASS)
    extra = set(CLASS) - set(REG)
    if missing or extra:
        sys.exit(f"classification mismatch: missing={sorted(missing)} extra={sorted(extra)}")
    ids = [r["id"] for r in RULES]
    dup = [i for i, n in collections.Counter(ids).items() if n > 1]
    if dup:
        sys.exit(f"duplicate rule ids: {dup}")
    for r in RULES:
        if r["norma_check"] not in REG:
            sys.exit(f"{r['id']} points at unknown check {r['norma_check']}")
        if r["class"] == "heuristic" and r["severity"] != "suggestion":
            sys.exit(f"{r['id']} is heuristic but not suggestion")
    free = [r for r in RULES if not is_paid(r["id"])]
    preset = ROOT / "presets/.norma"
    for rid, us in USES.items():
        for u in us:
            if " " not in u and not (preset / u).exists():
                sys.exit(f"{rid} reads .norma/{u}, which is missing from presets/.norma")
    paid = [r for r in RULES if is_paid(r["id"])]
    for r in free:
        if area(r["id"]) not in AREAS:
            sys.exit(f"{r['id']} has unknown area")
    free_checks = {r["norma_check"] for r in free}
    for cid in free_checks:
        if CLASS[cid][0] == "manual" and cid not in FREE_CLASS_OVERRIDE:
            sys.exit(f"{cid} is manual but has free rules and no override")
    paid_checks = {r["norma_check"] for r in paid}

    def free_class(cid):
        cls, why = CLASS[cid]
        if cid in free_checks:
            return FREE_CLASS_OVERRIDE.get(cid, (cls, why))
        if cls == "manual":
            return "manual", why
        return "paid-later", "All rules for this check need the navigation, an adapter, CI files or operations data. See spec/paid-later.md."

    fc = {cid: free_class(cid) for cid in REG}
    counts = collections.Counter(c for c, _ in fc.values())
    old = collections.Counter(c for c, _ in CLASS.values())
    rcounts = collections.Counter(r["class"] for r in free)
    scounts = collections.Counter(r["severity"] for r in free)
    acounts = collections.Counter(area(r["id"]) for r in free)
    vague_free = [v for i, v in enumerate(VAGUE, 1) if i not in VAGUE_PAID_IDX]
    vague_paid = [v for i, v in enumerate(VAGUE, 1) if i in VAGUE_PAID_IDX]

    out = ["# Norma Lint rule specification, free scope. Generated by spec/_build/build.py; do not edit by hand.",
           f"standard: {q('1.6')}", f"checks_total: {len(REG)}",
           f"areas: [{', '.join(AREAS)}]", "check_classes:"]
    for cid in REG:
        cls, why = fc[cid]
        out.append(f"  {cid}: {{class: {cls}, level: {REG[cid]['level']}, weight: {REG[cid]['weight']}, critical: {str(bool(REG[cid]['critical'])).lower()}, reason: {q(why)}}}")
    out.append("rules:")
    for r in free:
        out += rule_yaml(r)
    (ROOT / "spec/rules.yaml").write_text("\n".join(out) + "\n")

    md = ["# Norma Lint rule specification (free scope)", "",
          "Generated from `spec/_build/` by `python3 -I spec/_build/build.py`. Source: Norma 1.6, `norma/tools/checks.json` (119 checks).", "",
          "Free scope covers five areas: **prose**, **markdown**, **structure** (page structure), **consistency** (cross-page) and **llms** (llms.txt and llms-full.txt). Navigation, sidebar, layout, task flow, platform adapters and operations are in `spec/paid-later.md`. The editable files every rule reads are in `spec/norma-folder.md`.", "",
          "## Classes", "",
          "- **auto**: the free linter can score the check 2, 1 or 0 from source files and `.norma/`.",
          "- **heuristic**: the free linter finds likely faults in part or all of the check; a person confirms.",
          "- **manual**: needs judgment, the product, the original source or a rendered browser. Reported as `not_assessed`.",
          "- **paid-later**: every rule for the check is in `spec/paid-later.md`. The free linter reports it as `not_assessed`, reason \"outside the free scope\".", "",
          "## Counts", "",
          "| Class | Free scope | Before (phase 0) |", "|---|---|---|"]
    for c in ("auto", "heuristic", "manual", "paid-later"):
        md.append(f"| {c} | {counts[c]} | {old.get(c, 0)} |")
    md += [f"| **Total** | **{len(REG)}** | **{len(REG)}** |", "",
           f"Free rules: {len(free)} ({rcounts['auto']} auto, {rcounts['heuristic']} heuristic). Severity: {scounts['error']} error, {scounts['warning']} warning, {scounts['suggestion']} suggestion.", "",
           "By area: " + ", ".join(f"{a} {acounts[a]}" for a in AREAS) + ".", "",
           f"Moved to paid-later: {len(paid)} rules.", "",
           "## Checks by class", "", "| Check | Dimension | Level | Weight | Class | Why |", "|---|---|---|---|---|---|"]
    for cid in REG:
        cls, why = fc[cid]
        crit = " (critical)" if REG[cid]["critical"] else ""
        md.append(f"| {cid}{crit} | {REG[cid]['dimension']} | {REG[cid]['level']} | {REG[cid]['weight']} | {cls} | {why} |")
    md += ["", "## Vague points (pending your answers)", "",
           "Your answers were not attached. Each point keeps the phase 0 default until they arrive.", "",
           "| # | Where | What is vague | Default for now |", "|---|---|---|---|"]
    for i, (w, v, d) in enumerate(vague_free, 1):
        md.append(f"| {i} | {w} | {v} | {d} |")
    md += ["", "## Differences between the brief and Norma", ""] + [f"- {n}" for n in MAPPING_NOTES]
    md += ["", "## Rules", ""]
    for a in AREAS:
        md += [f"## Area: {a}", ""]
        for r in free:
            if area(r["id"]) == a:
                md += rule_md(r)
    (ROOT / "spec/rules.md").write_text("\n".join(md))

    pm = ["# Paid later: navigation, layout, task flow, adapters and operations", "",
          "Out of the free spec. Generated by `spec/_build/build.py`. These rules need the site's navigation (platform adapters), the platform config, CI files or operations data. They keep their phase 0 IDs so results stay comparable when they ship.", "",
          "## Platform adapters", "",
          "- **Docusaurus:** `sidebars.js` / `sidebars.ts` parsed with a JS parser (never `require`d), `docusaurus.config.*` navbar items, `_category_.json`, `onBrokenLinks`, `showLastUpdateTime`, redirects plugin.",
          "- **Mintlify:** `docs.json` navigation, tabs, anchors, redirects, `metadata.timestamp`.",
          "- **MkDocs:** `mkdocs.yml` nav, redirects plugin.",
          "- **Folders:** folder tree, `_category_.json` and `index.md` as a fallback.", "",
          "All adapters normalise to:", "", "```ts",
          "type NavNode = { label: string; path?: string; children: NavNode[]; external?: boolean; depth: number };",
          "type SiteModel = { topLevel: NavNode[]; sidebars: Record<string, NavNode[]>; pages: PageRef[] };",
          "```", "",
          "## Replaced, not moved", "",
          "- **NL-NV017** (llms.txt follows the navigation) is replaced in the free spec by **NL-LLM003** (llms.txt order by folders or a configured list). The navigation version returns here when adapters ship.", "",
          "## Checks that become assessable", "",
          ", ".join(sorted(paid_checks - free_checks, key=lambda c: (''.join(x for x in c if x.isalpha()), int(''.join(x for x in c if x.isdigit()))))), "",
          "## Vague points that belong here", "", "| Where | What is vague | Default |", "|---|---|---|"]
    for w, v, d in vague_paid:
        pm.append(f"| {w} | {v} | {d} |")
    pm += ["", f"## Rules ({len(paid)})", ""]
    for r in paid:
        pm += rule_md(r, free=False)
    (ROOT / "spec/paid-later.md").write_text("\n".join(pm))
    print("free", dict(counts), "| rules", len(free), dict(rcounts), dict(scounts), dict(acounts), "| paid rules", len(paid))


if __name__ == "__main__":
    main()
