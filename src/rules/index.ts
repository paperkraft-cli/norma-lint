import type { Rule } from "../types.js";
import { markdownRules } from "./markdown.js";
import { proseRules } from "./prose.js";
import { spellingRules } from "./spelling.js";
import { structureRules } from "./structure.js";
import { siteRules } from "./site.js";
import { llmsRules } from "./llms.js";

export const builtinRules: Rule[] = [...proseRules, ...spellingRules, ...markdownRules, ...structureRules, ...siteRules, ...llmsRules];

export function findRule(rules: Rule[], id: string): Rule | undefined {
  const want = id.toUpperCase();
  return rules.find((r) => r.id === want || r.also?.some((a) => a.id === want));
}
