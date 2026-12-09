import type { Node } from "unist";
import type { Position } from "../types.js";

export function start(node: Node | undefined): Position | undefined {
  const p = node?.position?.start;
  return p ? { line: p.line, column: p.column } : undefined;
}

/** Position of `offset` characters into a node whose raw text is `value`. */
export function offsetIn(node: Node, value: string, offset: number): Position | undefined {
  const at = start(node);
  if (!at) return undefined;
  const before = value.slice(0, offset);
  const breaks = before.split("\n").length - 1;
  if (breaks === 0) return { line: at.line, column: at.column + offset };
  return { line: at.line + breaks, column: offset - before.lastIndexOf("\n") };
}

export interface JsxAttribute {
  type: string;
  name?: string;
  value?: unknown;
}

export interface JsxElement extends Node {
  name: string | null;
  attributes: JsxAttribute[];
  children: Node[];
}

export function isJsx(node: Node): node is JsxElement {
  return node.type === "mdxJsxFlowElement" || node.type === "mdxJsxTextElement";
}

export function jsxAttr(node: JsxElement, name: string): JsxAttribute | undefined {
  return node.attributes.find((a) => a.type === "mdxJsxAttribute" && a.name === name);
}

export function hasSpread(node: JsxElement): boolean {
  return node.attributes.some((a) => a.type === "mdxJsxExpressionAttribute");
}

export function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}
