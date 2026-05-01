import type { TextTree } from "../model/tree";
import { validateTextTree } from "../operations/validate-tree";

export function parseTextTree(json: string | unknown): TextTree {
  const parsed = typeof json === "string" ? JSON.parse(json) : json;
  validateTextTree(parsed as TextTree);
  return parsed as TextTree;
}
