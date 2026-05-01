import type { NodeId } from "../model/ids";
import type { TextTree } from "../model/tree";

export function createSequentialNodeId(tree: TextTree): NodeId {
  let index = Object.keys(tree.nodes).length;
  let id = `node-${index}`;
  while (Object.prototype.hasOwnProperty.call(tree.nodes, id)) {
    index += 1;
    id = `node-${index}`;
  }
  return id;
}
