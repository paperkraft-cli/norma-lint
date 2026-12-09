export { loadConfig, ConfigError, NORMA_VERSION } from "./config.js";
export type { Config } from "./config.js";
export { collectFiles } from "./files.js";
export { lint } from "./engine.js";
export type { LintResult } from "./engine.js";
export { builtinRules, findRule } from "./rules/index.js";
export type * from "./types.js";
