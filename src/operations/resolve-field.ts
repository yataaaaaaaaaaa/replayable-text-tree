import { applyLinePatch } from "../diff/line-diff-engine";
import { getExistingNode, assertKnownField } from "../internals/assert";
import { TextTreeError, errorCodes } from "../model/errors";
import type { FieldName, NodeId } from "../model/ids";
import type { TextTree } from "../model/tree";

export function resolveField(tree: TextTree, nodeId: NodeId, fieldName: FieldName): string {
  assertKnownField(tree, fieldName);
  const node = getExistingNode(tree, nodeId);
  const stored = node.fields[fieldName];

  if (!stored) {
    throw new TextTreeError(errorCodes.invalidNode, `Node ${nodeId} is missing field ${fieldName}.`);
  }

  if (stored.kind === "raw") {
    return stored.text;
  }

  if (node.parentId === null) {
    throw new TextTreeError(errorCodes.invalidNode, `Root node field ${fieldName} cannot be stored as a diff.`);
  }

  const parentText = resolveField(tree, node.parentId, fieldName);
  return applyLinePatch(parentText, stored.patch);
}
