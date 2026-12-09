# Custom rules

House rules that Norma does not define. One YAML file per rule. Custom rule IDs start with `HOUSE-`, map to no Norma check, and are reported in their own section of the score output.

Phase 1 supports two kinds. Vale YAML styles are read in phase 3.

```yaml
id: HOUSE-001
kind: existence            # existence | substitution
area: prose
severity: warning
message: "Use the product's full name on first mention: {match}."
tokens: ["Acme Cloud"]     # existence: flag these
# swap: {"web-hook": "webhook"}   # substitution: flag the key, suggest the value
scope: prose               # prose | headings | frontmatter.title | frontmatter.description
```
