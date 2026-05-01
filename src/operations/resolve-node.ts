import { getExistingNode } from "../internals/assert";
import type { FieldName, NodeId } from "../model/ids";
import type { ResolvedTextTreeNode, TextTree } from "../model/tree";
import { resolveField } from "./resolve-field";

export function resolveNode(tree: TextTree, nodeId: NodeId): ResolvedTextTreeNode {
  const node = getExistingNode(tree, nodeId);
  const fields: Record<FieldName, string> = {};

  for (const fieldName of Object.keys(tree.schema.fields)) {
    fields[fieldName] = resolveField(tree, nodeId, fieldName);
  }

  const resolved: ResolvedTextTreeNode = {
    id: node.id,
    parentId: node.parentId,
    childIds: [...node.childIds],
    fields,
    createdAt: node.createdAt,
    updatedAt: node.updatedAt
  };

  if (node.metadata !== undefined) {
    resolved.metadata = node.metadata;
  }

  return resolved;
}
