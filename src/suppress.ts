import { visit } from "unist-util-visit";
import type { Page } from "./types.js";

/**
 * Inline switches:
 *   <!-- norma off NL-W003 -->   ...   <!-- norma on NL-W003 -->
 *   <!-- norma off-next-line NL-W003 -->
 * MDX uses {/* norma off NL-W003 *\/}. With no IDs a switch covers every rule.
 */
const HTML = /^<!--\s*norma\s+(off-next-line|off|on)\b([^]*?)-->$/;
const MDX = /^\s*\/\*\s*norma\s+(off-next-line|off|on)\b([^]*?)\*\/\s*$/;

interface Span {
  ids: Set<string> | null;
  from: number;
  to: number;
}

export class Switches {
  private spans: Span[] = [];

  constructor(page: Page) {
    const marks: { kind: string; ids: Set<string> | null; start: number; end: number }[] = [];
    visit(page.tree, (node) => {
      let match: RegExpMatchArray | null = null;
      if (node.type === "html") match = (node as { value: string }).value.trim().match(HTML);
      else if (node.type === "mdxFlowExpression" || node.type === "mdxTextExpression") {
        match = (node as { value: string }).value.match(MDX);
      }
      if (!match || !node.position) return;
      const list = match[2].split(/[\s,]+/).filter(Boolean);
      marks.push({
        kind: match[1],
        ids: list.length ? new Set(list) : null,
        start: node.position.start.line,
        end: node.position.end.line,
      });
    });

    const open: { ids: Set<string> | null; from: number }[] = [];
    for (const mark of marks) {
      if (mark.kind === "off-next-line") {
        this.spans.push({ ids: mark.ids, from: mark.end + 1, to: mark.end + 1 });
      } else if (mark.kind === "off") {
        open.push({ ids: mark.ids, from: mark.start });
      } else {
        for (let i = open.length - 1; i >= 0; i--) {
          if (sameIds(open[i].ids, mark.ids)) {
            this.spans.push({ ids: open[i].ids, from: open[i].from, to: mark.start });
            open.splice(i, 1);
            break;
          }
        }
      }
    }
    for (const left of open) this.spans.push({ ids: left.ids, from: left.from, to: Infinity });
  }

  isOff(ruleIds: string[], line: number): boolean {
    return this.spans.some(
      (s) => line >= s.from && line <= s.to && (s.ids === null || ruleIds.some((id) => s.ids!.has(id))),
    );
  }
}

function sameIds(a: Set<string> | null, b: Set<string> | null): boolean {
  if (a === null || b === null) return a === b;
  return a.size === b.size && [...a].every((id) => b.has(id));
}
