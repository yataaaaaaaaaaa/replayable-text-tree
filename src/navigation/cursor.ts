import { getExistingNode } from "../internals/assert";
import { TextTreeError, errorCodes } from "../model/errors";
import type { NodeId } from "../model/ids";
import type { ResolvedTextTreeNode, TextTree } from "../model/tree";
import { getChildren, getParent } from "../operations/navigation";
import { resolveNode } from "../operations/resolve-node";

export type TextTreeCursor = {
  currentNodeId: NodeId;
  backStack: NodeId[];
  forwardStack: NodeId[];
};

export function createTreeCursor(tree: TextTree, nodeId: NodeId = tree.rootId): TextTreeCursor {
  getExistingNode(tree, nodeId);
  return {
    currentNodeId: nodeId,
    backStack: [],
    forwardStack: []
  };
}

export function getCurrentNode(tree: TextTree, cursor: TextTreeCursor): ResolvedTextTreeNode {
  return resolveNode(tree, cursor.currentNodeId);
}

export function goToNode(tree: TextTree, cursor: TextTreeCursor, nodeId: NodeId): TextTreeCursor {
  getExistingNode(tree, nodeId);
  if (nodeId === cursor.currentNodeId) {
    return {
      currentNodeId: cursor.currentNodeId,
      backStack: [...cursor.backStack],
      forwardStack: [...cursor.forwardStack]
    };
  }

  return {
    currentNodeId: nodeId,
    backStack: [...cursor.backStack, cursor.currentNodeId],
    forwardStack: []
  };
}

export function goToParent(tree: TextTree, cursor: TextTreeCursor): TextTreeCursor {
  const parent = getParent(tree, cursor.currentNodeId);
  if (!parent) {
    throw new TextTreeError(errorCodes.navigation, "Current node has no parent.");
  }
  return goToNode(tree, cursor, parent.id);
}

export function goToChild(tree: TextTree, cursor: TextTreeCursor, childId: NodeId): TextTreeCursor {
  const children = getChildren(tree, cursor.currentNodeId);
  if (!children.some((child) => child.id === childId)) {
    throw new TextTreeError(errorCodes.navigation, `Node ${childId} is not a child of ${cursor.currentNodeId}.`);
  }
  return goToNode(tree, cursor, childId);
}

export function goBack(cursor: TextTreeCursor): TextTreeCursor {
  const previous = cursor.backStack[cursor.backStack.length - 1];
  if (previous === undefined) {
    throw new TextTreeError(errorCodes.navigation, "Cannot go back; history is empty.");
  }

  return {
    currentNodeId: previous,
    backStack: cursor.backStack.slice(0, -1),
    forwardStack: [cursor.currentNodeId, ...cursor.forwardStack]
  };
}

export function goForward(cursor: TextTreeCursor): TextTreeCursor {
  const next = cursor.forwardStack[0];
  if (next === undefined) {
    throw new TextTreeError(errorCodes.navigation, "Cannot go forward; history is empty.");
  }

  return {
    currentNodeId: next,
    backStack: [...cursor.backStack, cursor.currentNodeId],
    forwardStack: cursor.forwardStack.slice(1)
  };
}
