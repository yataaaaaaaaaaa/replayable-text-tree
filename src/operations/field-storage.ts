import { createLinePatch } from "../diff/line-diff-engine";
import type { FieldName, NodeId } from "../model/ids";
import type { StoredText } from "../model/stored-text";
import type { TextTree } from "../model/tree";
import { resolveField } from "./resolve-field";

export function createStoredTextForNode(tree: TextTree, nodeId: NodeId, fieldName: FieldName, fullText: string): StoredText {
  const node = tree.nodes[nodeId];
  const fieldDefinition = tree.schema.fields[fieldName];

  if (!node || !fieldDefinition) {
    throw new Error("createStoredTextForNode called with invalid node or field.");
  }

  if (node.parentId === null || fieldDefinition.storage === "raw") {
    return { kind: "raw", text: fullText };
  }

  const parentText = resolveField(tree, node.parentId, fieldName);
  return {
    kind: "diff",
    patch: createLinePatch(parentText, fullText)
  };
}
