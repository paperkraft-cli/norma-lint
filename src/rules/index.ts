import type { Rule } from "../types.js";
import { markdownRules } from "./markdown.js";
import { proseRules } from "./prose.js";

export const builtinRules: Rule[] = [...proseRules, ...markdownRules];

export function findRule(rules: Rule[], id: string): Rule | undefined {
  const want = id.toUpperCase();
  return rules.find((r) => r.id === want || r.also?.some((a) => a.id === want));
}
