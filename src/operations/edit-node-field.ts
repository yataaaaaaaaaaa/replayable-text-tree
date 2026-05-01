import { getExistingNode, assertKnownField } from "../internals/assert";
import { cloneJson } from "../internals/clone";
import { resolveNow } from "../internals/time";
import { TextTreeError, errorCodes } from "../model/errors";
import type { FieldName, NodeId } from "../model/ids";
import type { EditNodeFieldOptions } from "../model/options";
import type { TextTree } from "../model/tree";
import { createStoredTextForNode } from "./field-storage";
import { getChildren } from "./navigation";
import { resolveField } from "./resolve-field";

function collectDescendantIds(tree: TextTree, nodeId: NodeId): NodeId[] {
  const output: NodeId[] = [];
  const queue = getChildren(tree, nodeId).map((node) => node.id);

  while (queue.length > 0) {
    const currentId = queue.shift();
    if (currentId === undefined) break;
    output.push(currentId);
    for (const child of getChildren(tree, currentId)) {
      queue.push(child.id);
    }
  }

  return output;
}

export function editNodeField(
  tree: TextTree,
  nodeId: NodeId,
  fieldName: FieldName,
  newText: string,
  options: EditNodeFieldOptions = {}
): TextTree {
  getExistingNode(tree, nodeId);
  assertKnownField(tree, fieldName);

  if (typeof newText !== "string") {
    throw new TextTreeError(errorCodes.invalidField, `Edited field ${fieldName} must be a string.`);
  }

  const fieldDefinition = tree.schema.fields[fieldName];
  if (!fieldDefinition) {
    throw new TextTreeError(errorCodes.fieldNotFound, `Unknown field: ${fieldName}`);
  }

  const now = resolveNow(options.now);
  const descendantIds = fieldDefinition.storage === "diff" ? collectDescendantIds(tree, nodeId) : [];
  const previousDescendantTexts = new Map<NodeId, string>();

  for (const descendantId of descendantIds) {
    previousDescendantTexts.set(descendantId, resolveField(tree, descendantId, fieldName));
  }

  const nextTree = cloneJson(tree);
  const node = getExistingNode(nextTree, nodeId);
  node.fields[fieldName] = createStoredTextForNode(nextTree, nodeId, fieldName, newText);
  node.updatedAt = now;

  for (const descendantId of descendantIds) {
    const desiredText = previousDescendantTexts.get(descendantId);
    if (desiredText === undefined) continue;
    const descendant = getExistingNode(nextTree, descendantId);
    descendant.fields[fieldName] = createStoredTextForNode(nextTree, descendantId, fieldName, desiredText);
    descendant.updatedAt = now;
  }

  nextTree.updatedAt = now;
  return nextTree;
}
