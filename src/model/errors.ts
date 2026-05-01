export class TextTreeError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "TextTreeError";
    this.code = code;
  }
}

export const errorCodes = {
  invalidSchema: "ERR_INVALID_SCHEMA",
  invalidTree: "ERR_INVALID_TREE",
  invalidNode: "ERR_INVALID_NODE",
  invalidField: "ERR_INVALID_FIELD",
  nodeNotFound: "ERR_NODE_NOT_FOUND",
  fieldNotFound: "ERR_FIELD_NOT_FOUND",
  patchMismatch: "ERR_PATCH_MISMATCH",
  serialization: "ERR_SERIALIZATION",
  navigation: "ERR_NAVIGATION"
} as const;
