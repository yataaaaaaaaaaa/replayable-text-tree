import { getExistingNode } from "../internals/assert";
import type { NodeId } from "../model/ids";
import type { TextTree, TextTreeNode } from "../model/tree";

export function getNode(tree: TextTree, nodeId: NodeId): TextTreeNode {
  const node = getExistingNode(tree, nodeId);
  return {
    ...node,
    childIds: [...node.childIds],
    fields: { ...node.fields }
  };
}

export function getParent(tree: TextTree, nodeId: NodeId): TextTreeNode | null {
  const node = getExistingNode(tree, nodeId);
  if (node.parentId === null) return null;
  return getNode(tree, node.parentId);
}

export function getChildren(tree: TextTree, nodeId: NodeId): TextTreeNode[] {
  const node = getExistingNode(tree, nodeId);
  return node.childIds.map((childId) => getNode(tree, childId));
}

export function getAncestors(tree: TextTree, nodeId: NodeId): TextTreeNode[] {
  const ancestors: TextTreeNode[] = [];
  let current = getExistingNode(tree, nodeId);

  while (current.parentId !== null) {
    current = getExistingNode(tree, current.parentId);
    ancestors.unshift(getNode(tree, current.id));
  }

  return ancestors;
}

export function getPath(tree: TextTree, nodeId: NodeId): TextTreeNode[] {
  return [...getAncestors(tree, nodeId), getNode(tree, nodeId)];
}
