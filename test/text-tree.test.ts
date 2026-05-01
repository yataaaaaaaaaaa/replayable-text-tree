import { describe, expect, it } from "vitest";
import {
  addChildNode,
  createTextTree,
  createTreeCursor,
  editNodeField,
  getAncestors,
  getChildren,
  getCurrentNode,
  getPath,
  goBack,
  goForward,
  goToChild,
  goToParent,
  parseTextTree,
  resolveField,
  resolveNode,
  serializeTextTree,
  validateTextTree,
  type TextTreeSchema
} from "../src";

const schema: TextTreeSchema = {
  fields: {
    a: { storage: "diff", description: "Diff-backed text" },
    b: { storage: "raw", description: "Raw text" }
  }
};

const now = "2026-01-01T00:00:00.000Z";

describe("replayable text tree", () => {
  it("creates a root node with raw text for every field", () => {
    const tree = createTextTree(schema, { a: "A0", b: "B0" }, { now });

    expect(tree.rootId).toBe("node-0");
    expect(resolveField(tree, tree.rootId, "a")).toBe("A0");
    expect(resolveField(tree, tree.rootId, "b")).toBe("B0");
  });

  it("adds a child and stores diff-backed fields as diffs", () => {
    const tree = createTextTree(schema, { a: "hello\nworld\n", b: "raw-0" }, { now });
    const added = addChildNode(tree, tree.rootId, { a: "hello\nbranch\nworld\n", b: "raw-1" }, { now });
    const child = added.tree.nodes[added.nodeId]!;

    expect(child.fields.a.kind).toBe("diff");
    expect(child.fields.b.kind).toBe("raw");
    expect(resolveField(added.tree, added.nodeId, "a")).toBe("hello\nbranch\nworld\n");
    expect(resolveField(added.tree, added.nodeId, "b")).toBe("raw-1");
  });

  it("resolves chained diffs through ancestors", () => {
    let tree = createTextTree(schema, { a: "A0", b: "B0" }, { now });
    const one = addChildNode(tree, tree.rootId, { a: "A1", b: "B1" }, { now });
    tree = one.tree;
    const two = addChildNode(tree, one.nodeId, { a: "A2", b: "B2" }, { now });

    expect(resolveField(two.tree, two.nodeId, "a")).toBe("A2");
    expect(resolveNode(two.tree, two.nodeId).fields).toEqual({ a: "A2", b: "B2" });
  });

  it("supports branching without cross-branch mutation", () => {
    let tree = createTextTree(schema, { a: "root", b: "root" }, { now });
    const base = addChildNode(tree, tree.rootId, { a: "base", b: "base" }, { now });
    tree = base.tree;

    const left = addChildNode(tree, base.nodeId, { a: "left", b: "left" }, { nodeId: "left", now });
    tree = left.tree;
    const right = addChildNode(tree, base.nodeId, { a: "right", b: "right" }, { nodeId: "right", now });
    tree = right.tree;

    expect(resolveField(tree, "left", "a")).toBe("left");
    expect(resolveField(tree, "right", "a")).toBe("right");
    expect(getChildren(tree, base.nodeId).map((node) => node.id)).toEqual(["left", "right"]);
  });

  it("rebases descendant diffs when editing an ancestor", () => {
    let tree = createTextTree(schema, { a: "root", b: "root" }, { now });
    const child = addChildNode(tree, tree.rootId, { a: "child", b: "child" }, { now });
    tree = child.tree;
    const grandchild = addChildNode(tree, child.nodeId, { a: "grandchild", b: "grandchild" }, { now });
    tree = grandchild.tree;

    tree = editNodeField(tree, child.nodeId, "a", "edited child", { now });

    expect(resolveField(tree, child.nodeId, "a")).toBe("edited child");
    expect(resolveField(tree, grandchild.nodeId, "a")).toBe("grandchild");
  });

  it("edits raw fields directly", () => {
    let tree = createTextTree(schema, { a: "A0", b: "B0" }, { now });
    const child = addChildNode(tree, tree.rootId, { a: "A1", b: "B1" }, { now });
    tree = editNodeField(child.tree, child.nodeId, "b", "B1 edited", { now });

    expect(tree.nodes[child.nodeId]!.fields.b.kind).toBe("raw");
    expect(resolveField(tree, child.nodeId, "b")).toBe("B1 edited");
  });

  it("returns ancestors and paths", () => {
    let tree = createTextTree(schema, { a: "A0", b: "B0" }, { now });
    const one = addChildNode(tree, tree.rootId, { a: "A1", b: "B1" }, { nodeId: "one", now });
    tree = one.tree;
    const two = addChildNode(tree, one.nodeId, { a: "A2", b: "B2" }, { nodeId: "two", now });

    expect(getAncestors(two.tree, "two").map((node) => node.id)).toEqual(["node-0", "one"]);
    expect(getPath(two.tree, "two").map((node) => node.id)).toEqual(["node-0", "one", "two"]);
  });

  it("supports browser-like cursor back and forward", () => {
    let tree = createTextTree(schema, { a: "root", b: "root" }, { now });
    const child = addChildNode(tree, tree.rootId, { a: "child", b: "child" }, { nodeId: "child", now });
    tree = child.tree;

    let cursor = createTreeCursor(tree);
    cursor = goToChild(tree, cursor, "child");
    expect(getCurrentNode(tree, cursor).fields.a).toBe("child");

    cursor = goToParent(tree, cursor);
    expect(cursor.currentNodeId).toBe(tree.rootId);

    cursor = goBack(cursor);
    expect(cursor.currentNodeId).toBe("child");

    cursor = goForward(cursor);
    expect(cursor.currentNodeId).toBe(tree.rootId);
  });

  it("serializes, parses, and validates", () => {
    const tree = createTextTree(schema, { a: "A0", b: "B0" }, { now });
    const json = serializeTextTree(tree);
    const parsed = parseTextTree(json);

    validateTextTree(parsed);
    expect(resolveField(parsed, parsed.rootId, "a")).toBe("A0");
  });

  it("rejects missing fields", () => {
    expect(() => createTextTree(schema, { a: "A0" }, { now })).toThrow(/Root fields must exactly match/);
  });
});
