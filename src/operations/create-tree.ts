import { assertSafeObjectKey } from "../internals/keys";
import { resolveNow } from "../internals/time";
import { TextTreeError, errorCodes } from "../model/errors";
import type { FieldName } from "../model/ids";
import type { CreateTextTreeOptions } from "../model/options";
import type { TextTreeSchema } from "../model/schema";
import type { StoredText } from "../model/stored-text";
import type { TextTree } from "../model/tree";
import { assertJsonSerializable } from "../serialization/assert-json-serializable";
import { validateSchema } from "./validate-schema";

function assertExactRootFields(schema: TextTreeSchema, rootFields: Record<FieldName, string>): void {
  assertJsonSerializable(rootFields, "rootFields");

  const expected = Object.keys(schema.fields).sort();
  const actual = Object.keys(rootFields).sort();

  for (const fieldName of actual) {
    assertSafeObjectKey(fieldName, "Root field name");
  }

  if (expected.length !== actual.length || expected.some((fieldName, index) => fieldName !== actual[index])) {
    throw new TextTreeError(
      errorCodes.invalidField,
      `Root fields must exactly match schema fields. Expected [${expected.join(", ")}], got [${actual.join(", ")}].`
    );
  }

  for (const [fieldName, text] of Object.entries(rootFields)) {
    if (typeof text !== "string") {
      throw new TextTreeError(errorCodes.invalidField, `Root field ${fieldName} must be a string.`);
    }
  }
}

export function createTextTree(
  schema: TextTreeSchema,
  rootFields: Record<FieldName, string>,
  options: CreateTextTreeOptions = {}
): TextTree {
  validateSchema(schema);
  assertExactRootFields(schema, rootFields);

  const now = resolveNow(options.now);
  const rootId = options.rootId ?? "node-0";
  assertSafeObjectKey(rootId, "Root node id");

  const storedFields: Record<FieldName, StoredText> = {};
  for (const [fieldName, text] of Object.entries(rootFields)) {
    storedFields[fieldName] = { kind: "raw", text };
  }

  const tree: TextTree = {
    version: 1,
    schema,
    rootId,
    nodes: {
      [rootId]: {
        id: rootId,
        parentId: null,
        childIds: [],
        fields: storedFields,
        createdAt: now,
        updatedAt: now
      }
    },
    createdAt: now,
    updatedAt: now
  };

  if (options.metadata !== undefined) {
    assertJsonSerializable(options.metadata, "options.metadata");
    tree.metadata = options.metadata;
  }

  return tree;
}
