import { applyLinePatch } from "../diff/line-diff-engine";
import { assertSafeObjectKey } from "../internals/keys";
import { TextTreeError, errorCodes } from "../model/errors";
import type { FieldName, NodeId } from "../model/ids";
import type { DiffStoredText, RawStoredText, StoredText } from "../model/stored-text";
import type { TextTree } from "../model/tree";
import { assertJsonSerializable } from "../serialization/assert-json-serializable";
import { resolveField } from "./resolve-field";
import { validateSchema } from "./validate-schema";

function assertRawStoredText(value: RawStoredText, path: string): void {
  if (typeof value.text !== "string") {
    throw new TextTreeError(errorCodes.invalidTree, `${path}.text must be a string.`);
  }
}

function assertDiffStoredText(value: DiffStoredText, path: string): void {
  if (!value.patch || value.patch.format !== "rtt-line-patch-v1" || !Array.isArray(value.patch.ops)) {
    throw new TextTreeError(errorCodes.invalidTree, `${path}.patch must be an rtt-line-patch-v1 patch.`);
  }

  for (const [index, op] of value.patch.ops.entries()) {
    if (op.type !== "equal" && op.type !== "insert" && op.type !== "delete") {
      throw new TextTreeError(errorCodes.invalidTree, `${path}.patch.ops[${index}].type is invalid.`);
    }
    if (!Array.isArray(op.lines) || op.lines.some((line) => typeof line !== "string")) {
      throw new TextTreeError(errorCodes.invalidTree, `${path}.patch.ops[${index}].lines must be an array of strings.`);
    }
  }
}

function assertStoredText(value: StoredText, expectedKind: "raw" | "diff", path: string): void {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new TextTreeError(errorCodes.invalidTree, `${path} must be a stored text object.`);
  }

  if (value.kind !== expectedKind) {
    throw new TextTreeError(errorCodes.invalidTree, `${path} must be stored as ${expectedKind}.`);
  }

  if (value.kind === "raw") {
    assertRawStoredText(value, path);
  } else {
    assertDiffStoredText(value, path);
  }
}

export function validateTextTree(tree: TextTree): void {
  assertJsonSerializable(tree, "tree");

  if (!tree || typeof tree !== "object" || Array.isArray(tree)) {
    throw new TextTreeError(errorCodes.invalidTree, "Tree must be a plain object.");
  }

  if (tree.version !== 1) {
    throw new TextTreeError(errorCodes.invalidTree, "Tree version must be 1.");
  }

  validateSchema(tree.schema);

  if (typeof tree.rootId !== "string") {
    throw new TextTreeError(errorCodes.invalidTree, "Tree rootId must be a string.");
  }
  assertSafeObjectKey(tree.rootId, "Root node id");

  if (!tree.nodes || typeof tree.nodes !== "object" || Array.isArray(tree.nodes)) {
    throw new TextTreeError(errorCodes.invalidTree, "Tree nodes must be an object.");
  }

  const nodeIds = Object.keys(tree.nodes);
  if (!nodeIds.includes(tree.rootId)) {
    throw new TextTreeError(errorCodes.invalidTree, `Root node does not exist: ${tree.rootId}`);
  }

  const schemaFields = Object.keys(tree.schema.fields).sort();

  for (const nodeId of nodeIds) {
    assertSafeObjectKey(nodeId, "Node id");
    const node = tree.nodes[nodeId];
    if (!node) {
      throw new TextTreeError(errorCodes.invalidTree, `Missing node entry: ${nodeId}`);
    }
    if (node.id !== nodeId) {
      throw new TextTreeError(errorCodes.invalidTree, `Node key ${nodeId} does not match node.id ${node.id}.`);
    }
    if (typeof node.createdAt !== "string" || typeof node.updatedAt !== "string") {
      throw new TextTreeError(errorCodes.invalidTree, `Node ${nodeId} timestamps must be strings.`);
    }
    if (node.parentId !== null && !tree.nodes[node.parentId]) {
      throw new TextTreeError(errorCodes.invalidTree, `Node ${nodeId} parent does not exist: ${node.parentId}`);
    }
    if (!Array.isArray(node.childIds)) {
      throw new TextTreeError(errorCodes.invalidTree, `Node ${nodeId} childIds must be an array.`);
    }
    for (const childId of node.childIds) {
      const child = tree.nodes[childId];
      if (!child) {
        throw new TextTreeError(errorCodes.invalidTree, `Node ${nodeId} child does not exist: ${childId}`);
      }
      if (child.parentId !== nodeId) {
        throw new TextTreeError(errorCodes.invalidTree, `Child ${childId} does not point back to parent ${nodeId}.`);
      }
    }

    const actualFields = Object.keys(node.fields).sort();
    if (schemaFields.length !== actualFields.length || schemaFields.some((fieldName, index) => fieldName !== actualFields[index])) {
      throw new TextTreeError(errorCodes.invalidTree, `Node ${nodeId} fields do not match schema fields.`);
    }

    for (const fieldName of schemaFields) {
      const fieldDefinition = tree.schema.fields[fieldName];
      const stored = node.fields[fieldName];
      if (!fieldDefinition || !stored) {
        throw new TextTreeError(errorCodes.invalidTree, `Node ${nodeId} missing field ${fieldName}.`);
      }
      const expectedKind = node.parentId === null || fieldDefinition.storage === "raw" ? "raw" : "diff";
      assertStoredText(stored, expectedKind, `nodes.${nodeId}.fields.${fieldName}`);
    }
  }

  const visited = new Set<NodeId>();
  const active = new Set<NodeId>();

  function visit(nodeId: NodeId): void {
    if (active.has(nodeId)) {
      throw new TextTreeError(errorCodes.invalidTree, `Cycle detected at node ${nodeId}.`);
    }
    if (visited.has(nodeId)) return;
    active.add(nodeId);
    const node = tree.nodes[nodeId];
    if (!node) {
      throw new TextTreeError(errorCodes.invalidTree, `Missing node ${nodeId}.`);
    }
    for (const childId of node.childIds) {
      visit(childId);
    }
    active.delete(nodeId);
    visited.add(nodeId);
  }

  visit(tree.rootId);

  if (visited.size !== nodeIds.length) {
    throw new TextTreeError(errorCodes.invalidTree, "Tree contains nodes that are not reachable from root.");
  }

  for (const nodeId of nodeIds) {
    for (const fieldName of schemaFields) {
      resolveField(tree, nodeId, fieldName);
    }
  }
}
