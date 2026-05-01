import type { FieldName, NodeId } from "./ids";
import type { JsonObject } from "./json";
import type { TextTreeSchema } from "./schema";
import type { StoredText } from "./stored-text";

export type TextTreeNode = {
  id: NodeId;
  parentId: NodeId | null;
  childIds: NodeId[];
  fields: Record<FieldName, StoredText>;
  createdAt: string;
  updatedAt: string;
  metadata?: JsonObject;
};

export type TextTree = {
  version: 1;
  schema: TextTreeSchema;
  rootId: NodeId;
  nodes: Record<NodeId, TextTreeNode>;
  createdAt: string;
  updatedAt: string;
  metadata?: JsonObject;
};

export type ResolvedTextTreeNode = {
  id: NodeId;
  parentId: NodeId | null;
  childIds: NodeId[];
  fields: Record<FieldName, string>;
  createdAt: string;
  updatedAt: string;
  metadata?: JsonObject;
};
