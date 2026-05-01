import { TextTreeError, errorCodes } from "../model/errors";
import type { TextTreeSchema } from "../model/schema";
import { assertSafeObjectKey, objectKeys } from "../internals/keys";
import { assertJsonSerializable } from "../serialization/assert-json-serializable";

export function validateSchema(schema: TextTreeSchema): void {
  assertJsonSerializable(schema, "schema");

  if (!schema || typeof schema !== "object" || Array.isArray(schema)) {
    throw new TextTreeError(errorCodes.invalidSchema, "Schema must be a plain object.");
  }

  if (!schema.fields || typeof schema.fields !== "object" || Array.isArray(schema.fields)) {
    throw new TextTreeError(errorCodes.invalidSchema, "Schema must contain a fields object.");
  }

  const fieldNames = objectKeys(schema.fields);
  if (fieldNames.length === 0) {
    throw new TextTreeError(errorCodes.invalidSchema, "Schema must define at least one field.");
  }

  for (const fieldName of fieldNames) {
    assertSafeObjectKey(fieldName, "Field name");
    const definition = schema.fields[fieldName];
    if (!definition || typeof definition !== "object" || Array.isArray(definition)) {
      throw new TextTreeError(errorCodes.invalidSchema, `Field ${fieldName} must be a plain object.`);
    }
    if (definition.storage !== "raw" && definition.storage !== "diff") {
      throw new TextTreeError(errorCodes.invalidSchema, `Field ${fieldName} must use storage "raw" or "diff".`);
    }
  }
}
