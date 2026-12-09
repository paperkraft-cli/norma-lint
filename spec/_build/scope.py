"""Free scope versus paid-later, areas, and the editable lists each rule reads.

Free scope: prose, markdown, structure, consistency, llms. Everything that needs the site's
navigation, a platform adapter, the built site, CI files or operations data is paid-later.
"""

AREAS = ["prose", "markdown", "structure", "consistency", "llms"]

# Rules that leave the free spec, by family or by ID.
PAID_FAMILIES = ("NV", "TF", "LY", "OP")
PAID_IDS = {
    "NL-PT003",            # product areas come from the navigation
    "NL-X002",             # redirects are read from platform config (adapter)
    "NL-X003", "NL-X003-2",  # sidebar groups
    "NL-D009",             # platform setting that shows the date (adapter)
}
FREE_NV_EXCEPTIONS = set()  # the llms order rule is NL-LLM003, not an NV rule


def family(rule_id):
    core = rule_id.split("-")[1]
    return "".join(ch for ch in core if ch.isalpha())


def is_paid(rule_id):
    return family(rule_id) in PAID_FAMILIES or rule_id in PAID_IDS


AREA_BY_FAMILY = {
    "PT": "structure", "T": "structure", "P": "structure", "R": "structure", "A": "structure",
    "W": "prose", "S": "prose",
    "C": "markdown", "AC": "markdown",
    "X": "consistency",
    "LLM": "llms",
}
AREA_BY_ID = {
    "NL-A002": "prose", "NL-A002-2": "prose",
    "NL-D001": "consistency",
    "NL-D003": "markdown",
    "NL-D008": "prose",
    "NL-D009-2": "prose",
    "NL-D011": "llms",
    "NL-D012": "structure",
    "NL-T003": "markdown",
}


def area(rule_id):
    return AREA_BY_ID.get(rule_id) or AREA_BY_FAMILY[family(rule_id)]


# Editable files in .norma/ that each rule reads. Every word list lives in a file.
USES = {
    "NL-PT001": ["lists/action-verbs.txt"],
    "NL-PT002-2": ["lists/action-verbs.txt"],
    "NL-T001": ["lists/generic-headings.txt"],
    "NL-T001-2": ["lists/ing-nouns.txt", "vocab/accept.txt"],
    "NL-T002-3": ["lists/description-openers.txt"],
    "NL-T003-2": ["lists/heading-number-patterns.txt"],
    "NL-T003-3": ["vocab/accept.txt", "vocab/terms.yaml", "lists/stopwords.txt"],
    "NL-T003-4": ["lists/generic-headings.txt"],
    "NL-T004": ["templates/"],
    "NL-P001": ["lists/prerequisite-headings.txt"],
    "NL-P001-2": ["lists/prerequisite-phrases.txt", "lists/roles.txt"],
    "NL-P002": ["lists/action-verbs.txt", "lists/result-verbs.txt"],
    "NL-P002-2": ["lists/action-verbs.txt", "lists/sequence-words.txt"],
    "NL-P002-3": ["lists/action-verbs.txt", "lists/step-openers.txt"],
    "NL-P003": ["lists/result-verbs.txt"],
    "NL-P004": ["lists/destructive-verbs.txt", "lists/irreversible-phrases.txt"],
    "NL-P006": ["templates/"],
    "NL-R002": ["lists/action-verbs.txt"],
    "NL-R002-2": ["lists/advice-phrases.txt"],
    "NL-X005": ["norma.yaml parallel_groups", "templates/"],
    "NL-X005-2": ["lists/action-verbs.txt", "lists/ing-nouns.txt", "vocab/accept.txt"],
    "NL-X006": ["lists/stopwords.txt"],
    "NL-X007": ["norma.yaml entry_pages"],
    "NL-X008-2": ["vocab/terms.yaml", "vocab/accept.txt"],
    "NL-X010": ["templates/"],
    "NL-W001": ["lists/first-person.txt"],
    "NL-W001-2": ["lists/irregular-participles.txt", "lists/participle-adjectives.txt"],
    "NL-W002": ["lists/ui-verbs.yaml"],
    "NL-W002-2": ["lists/ui-verbs.yaml", "lists/ui-element-types.txt"],
    "NL-W003": ["vocab/terms.yaml"],
    "NL-W004": ["lists/banned.yaml", "vocab/reject.txt", "vocab/accept.txt"],
    "NL-W004-2": ["lists/banned.yaml"],
    "NL-W004-3": ["lists/praise.txt"],
    "NL-W005": ["lists/abbreviations.txt"],
    "NL-W006": ["lists/link-text.txt"],
    "NL-W007": ["lists/pronoun-openers.txt"],
    "NL-D008": ["lists/pronoun-openers.txt"],
    "NL-C001-2": ["lists/shell-languages.txt", "lists/prompt-patterns.txt"],
    "NL-C003": ["lists/placeholder-forms.yaml"],
    "NL-S001-3": ["lists/spelling-pairs.tsv", "vocab/accept.txt"],
    "NL-A001": ["lists/hiding-components.txt"],
    "NL-A002": ["lists/positional-phrases.txt"],
    "NL-A002-2": ["lists/positional-phrases.txt"],
    "NL-D009-2": ["lists/value-in-image-phrases.txt"],
    "NL-AC011-2": ["lists/generic-alt-text.txt"],
    "NL-X008": ["vocab/terms.yaml"],
    "NL-LLM014": ["lists/truncation-markers.txt"],
    "NL-LLM015": ["lists/mdx-allowed-html.txt"],
}

# Free-scope class for checks whose free rules cover less than before.
FREE_CLASS_OVERRIDE = {
    "X7": ("heuristic", "Orphan pages (no inbound link) are found; 'reachable from the sidebar' needs the navigation (paid-later)."),
    "NV17": ("heuristic", "llms.txt order is checked against folders or a configured list, a stand-in for the navigation."),
    "D9": ("heuristic", "'See the screenshot' phrases are found; the platform's last-updated setting is paid-later."),
    "D10": ("heuristic", "llms-full.txt is checked for full pages, order, truncation, MDX and fences; per-page Markdown versions need the built site."),
}
