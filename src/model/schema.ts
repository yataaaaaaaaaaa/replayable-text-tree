import type { FieldName } from "./ids";
import type { JsonObject } from "./json";

export type TextStorageMode = "raw" | "diff";

export type TextFieldDefinition = {
  /** Raw stores the complete text at every node. Diff stores root as raw and descendants as parent-relative patches. */
  storage: TextStorageMode;
  description?: string;
  metadata?: JsonObject;
};

export type TextTreeSchema = {
  fields: Record<FieldName, TextFieldDefinition>;
  metadata?: JsonObject;
};
