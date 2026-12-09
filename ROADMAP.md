# Norma Lint roadmap

## Now

- Commands: `norma-lint lint`, `init`, `init --update`, `rules`, `explain`.
- Markdown (`.md`) and MDX (`.mdx`), with frontmatter and GitHub tables.
- Output: terminal, `--format line`, `--format json`, `--format github`.
- Five areas: prose, Markdown, page structure, cross-page consistency, llms.txt and llms-full.txt. Run `norma-lint rules` for the list.

## Next

- More rules for prose and page structure, and a larger dictionary of technical words.
- `--fix` for safe one-to-one swaps, such as preferred terms.
- Custom rules in YAML, and a JSON schema for `norma.yaml`.
- A VS Code extension and a GitHub Action.
- Faster runs on large docs sets.
