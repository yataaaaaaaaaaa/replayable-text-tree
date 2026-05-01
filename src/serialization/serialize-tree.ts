import type { TextTree } from "../model/tree";
import { validateTextTree } from "../operations/validate-tree";

export function serializeTextTree(tree: TextTree, space?: number): string {
  validateTextTree(tree);
  return JSON.stringify(tree, null, space);
}
