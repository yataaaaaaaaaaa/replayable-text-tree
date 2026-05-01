export type { DiffEngine } from "./diff/diff-engine";
export { lineDiffEngine, createLinePatch, applyLinePatch } from "./diff/line-diff-engine";

export type { FieldName, NodeId } from "./model/ids";
export type { JsonArray, JsonObject, JsonPrimitive, JsonValue } from "./model/json";
export type { TextPatch, TextPatchOperation } from "./model/patch";
export type { TextFieldDefinition, TextStorageMode, TextTreeSchema } from "./model/schema";
export type { DiffStoredText, RawStoredText, StoredText } from "./model/stored-text";
export type { ResolvedTextTreeNode, TextTree, TextTreeNode } from "./model/tree";
export type {
  AddChildNodeOptions,
  AddChildNodeResult,
  ClockInput,
  CreateTextTreeOptions,
  EditNodeFieldOptions
} from "./model/options";
export { TextTreeError, errorCodes } from "./model/errors";

export { assertJsonSerializable, isJsonSerializable } from "./serialization/assert-json-serializable";
export { parseTextTree } from "./serialization/parse-tree";
export { serializeTextTree } from "./serialization/serialize-tree";

export { createTextTree } from "./operations/create-tree";
export { addChildNode } from "./operations/add-child-node";
export { editNodeField } from "./operations/edit-node-field";
export { resolveField } from "./operations/resolve-field";
export { resolveNode } from "./operations/resolve-node";
export { getAncestors, getChildren, getNode, getParent, getPath } from "./operations/navigation";
export { validateSchema } from "./operations/validate-schema";
export { validateTextTree } from "./operations/validate-tree";

export type { TextTreeCursor } from "./navigation/cursor";
export {
  createTreeCursor,
  getCurrentNode,
  goBack,
  goForward,
  goToChild,
  goToNode,
  goToParent
} from "./navigation/cursor";
