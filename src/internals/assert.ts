import { TextTreeError, errorCodes } from "../model/errors";
import type { FieldName, NodeId } from "../model/ids";
import type { TextTree, TextTreeNode } from "../model/tree";

export function getExistingNode(tree: TextTree, nodeId: NodeId): TextTreeNode {
  const node = tree.nodes[nodeId];
  if (!node) {
    throw new TextTreeError(errorCodes.nodeNotFound, `Node not found: ${nodeId}`);
  }
  return node;
}

export function assertKnownField(tree: TextTree, fieldName: FieldName): void {
  if (!Object.prototype.hasOwnProperty.call(tree.schema.fields, fieldName)) {
    throw new TextTreeError(errorCodes.fieldNotFound, `Unknown field: ${fieldName}`);
  }
}

export function assertNoDuplicateNode(tree: TextTree, nodeId: NodeId): void {
  if (Object.prototype.hasOwnProperty.call(tree.nodes, nodeId)) {
    throw new TextTreeError(errorCodes.invalidNode, `Node already exists: ${nodeId}`);
  }
}
