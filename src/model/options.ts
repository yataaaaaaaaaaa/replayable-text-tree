import type { JsonObject } from "./json";
import type { NodeId } from "./ids";

export type ClockInput = string | (() => string);

export type CreateTextTreeOptions = {
  rootId?: NodeId;
  now?: ClockInput;
  metadata?: JsonObject;
};

export type AddChildNodeOptions = {
  nodeId?: NodeId;
  now?: ClockInput;
  metadata?: JsonObject;
};

export type EditNodeFieldOptions = {
  now?: ClockInput;
};

export type AddChildNodeResult = {
  tree: import("./tree").TextTree;
  nodeId: NodeId;
};
