import { getExistingNode, assertNoDuplicateNode } from "../internals/assert";
import { cloneJson } from "../internals/clone";
import { createSequentialNodeId } from "../internals/ids";
import { assertSafeObjectKey } from "../internals/keys";
import { resolveNow } from "../internals/time";
import { TextTreeError, errorCodes } from "../model/errors";
import type { FieldName, NodeId } from "../model/ids";
import type { AddChildNodeOptions, AddChildNodeResult } from "../model/options";
import type { StoredText } from "../model/stored-text";
import type { TextTree } from "../model/tree";
import { assertJsonSerializable } from "../serialization/assert-json-serializable";
import { createStoredTextForNode } from "./field-storage";

function assertExactFields(tree: TextTree, fields: Record<FieldName, string>): void {
  assertJsonSerializable(fields, "fields");

  const expected = Object.keys(tree.schema.fields).sort();
  const actual = Object.keys(fields).sort();

  for (const fieldName of actual) {
    assertSafeObjectKey(fieldName, "Field name");
  }

  if (expected.length !== actual.length || expected.some((fieldName, index) => fieldName !== actual[index])) {
    throw new TextTreeError(
      errorCodes.invalidField,
      `Fields must exactly match schema fields. Expected [${expected.join(", ")}], got [${actual.join(", ")}].`
    );
  }

  for (const [fieldName, text] of Object.entries(fields)) {
    if (typeof text !== "string") {
      throw new TextTreeError(errorCodes.invalidField, `Field ${fieldName} must be a string.`);
    }
  }
}

export function addChildNode(
  tree: TextTree,
  parentId: NodeId,
  fields: Record<FieldName, string>,
  options: AddChildNodeOptions = {}
): AddChildNodeResult {
  getExistingNode(tree, parentId);
  assertExactFields(tree, fields);

  const nextTree = cloneJson(tree);
  const parent = getExistingNode(nextTree, parentId);
  const nodeId = options.nodeId ?? createSequentialNodeId(nextTree);
  assertSafeObjectKey(nodeId, "Node id");
  assertNoDuplicateNode(nextTree, nodeId);

  const now = resolveNow(options.now);
  const storedFields: Record<FieldName, StoredText> = {};

  nextTree.nodes[nodeId] = {
    id: nodeId,
    parentId,
    childIds: [],
    fields: storedFields,
    createdAt: now,
    updatedAt: now
  };

  if (options.metadata !== undefined) {
    assertJsonSerializable(options.metadata, "options.metadata");
    nextTree.nodes[nodeId]!.metadata = options.metadata;
  }

  for (const [fieldName, text] of Object.entries(fields)) {
    storedFields[fieldName] = createStoredTextForNode(nextTree, nodeId, fieldName, text);
  }

  parent.childIds.push(nodeId);
  parent.updatedAt = now;
  nextTree.updatedAt = now;

  return { tree: nextTree, nodeId };
}
