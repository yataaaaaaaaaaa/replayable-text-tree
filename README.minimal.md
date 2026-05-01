# Replayable Text Tree - Minimal README

A small TypeScript package for storing a serializable branching tree of nodes.

Each node contains the same named text fields. A field can be stored as:

- `raw`: full text at every node
- `diff`: root stores full text, descendants store a patch from the parent text

The package is framework-free and stores only JSON-compatible data.

## Install

```bash
npm install @replayable-text-tree/core
```

## Create a tree

```ts
import { createTextTree } from "@replayable-text-tree/core";

const tree = createTextTree(
  {
    fields: {
      a: { storage: "diff" },
      b: { storage: "raw" }
    }
  },
  {
    a: "root text for a",
    b: "root text for b"
  }
);
```

## Add a child node

```ts
import { addChildNode } from "@replayable-text-tree/core";

const added = addChildNode(tree, tree.rootId, {
  a: "child text for a",
  b: "child text for b"
});

const nextTree = added.tree;
const childId = added.nodeId;
```

For field `a`, the child stores a diff from the parent. For field `b`, the child stores raw text.

## Read resolved text

```ts
import { resolveField, resolveNode } from "@replayable-text-tree/core";

const a = resolveField(nextTree, childId, "a");
const node = resolveNode(nextTree, childId);

console.log(a);
console.log(node.fields.b);
```

## Edit a field

```ts
import { editNodeField } from "@replayable-text-tree/core";

const editedTree = editNodeField(nextTree, childId, "a", "edited child text for a");
```

If the field is diff-backed, the package compares the parent resolved text with the edited text and stores a new patch.

## Navigate

```ts
import {
  createTreeCursor,
  getCurrentNode,
  goToChild,
  goToParent,
  goBack,
  goForward
} from "@replayable-text-tree/core";

let cursor = createTreeCursor(editedTree);

cursor = goToChild(editedTree, cursor, childId);
console.log(getCurrentNode(editedTree, cursor).fields.a);

cursor = goToParent(editedTree, cursor);
cursor = goBack(cursor);
cursor = goForward(cursor);
```

The tree is persistent data. The cursor is navigation state.

## Serialize

```ts
import { serializeTextTree, parseTextTree } from "@replayable-text-tree/core";

const saved = serializeTextTree(editedTree);
const loaded = parseTextTree(saved);
```
