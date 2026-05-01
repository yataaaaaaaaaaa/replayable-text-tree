# Replayable Text Tree

A framework-free TypeScript package for managing a serializable, replayable, branching tree of named text fields.

Each node in the tree has the same field names. Each field is configured once in the schema as either:

- `raw`: every node stores the full text
- `diff`: the root stores the full text, and descendants store a patch from the parent node's resolved text

The package gives you pure functions to create, edit, resolve, navigate, validate, serialize, and parse the tree.

It does **not** own UI state, backend calls, generation jobs, async runtime state, or persistence adapters.

---

## Why this exists

This package is useful when you need a text state history that is:

- inspectable
- serializable
- replayable
- editable
- branchable
- safe to store as JSON
- independent from React, Zustand, Electron, browsers, or backend clients

A typical shape is:

```txt
schema:
  a: diff
  b: raw

nodes:
  node-0
    └─ node-1
        └─ node-2
            ├─ node-3
            └─ node-4
```

Every node has both `a` and `b`.

For `a`, node descendants store diffs from their parent.

For `b`, every node stores the complete raw text.

---

## Install

```bash
npm install @replayable-text-tree/core
```

---

## Quick start

```ts
import {
  addChildNode,
  createTextTree,
  resolveField,
  resolveNode
} from "@replayable-text-tree/core";

const tree = createTextTree(
  {
    fields: {
      a: { storage: "diff" },
      b: { storage: "raw" }
    }
  },
  {
    a: "root A",
    b: "root B"
  }
);

const added = addChildNode(tree, tree.rootId, {
  a: "child A",
  b: "child B"
});

console.log(resolveField(added.tree, added.nodeId, "a"));
console.log(resolveNode(added.tree, added.nodeId).fields);
```

---

## Core model

### `TextTree`

The full serializable object.

```ts
type TextTree = {
  version: 1;
  schema: TextTreeSchema;
  rootId: NodeId;
  nodes: Record<NodeId, TextTreeNode>;
  createdAt: string;
  updatedAt: string;
  metadata?: JsonObject;
};
```

### `TextTreeSchema`

Defines the named text fields available on every node.

```ts
type TextTreeSchema = {
  fields: Record<FieldName, TextFieldDefinition>;
  metadata?: JsonObject;
};

type TextFieldDefinition = {
  storage: "raw" | "diff";
  description?: string;
  metadata?: JsonObject;
};
```

### `TextTreeNode`

A node in the branching tree.

```ts
type TextTreeNode = {
  id: NodeId;
  parentId: NodeId | null;
  childIds: NodeId[];
  fields: Record<FieldName, StoredText>;
  createdAt: string;
  updatedAt: string;
  metadata?: JsonObject;
};
```

### `StoredText`

The stored representation of a field.

```ts
type StoredText =
  | { kind: "raw"; text: string }
  | { kind: "diff"; patch: TextPatch };
```

You usually do not read `StoredText` directly. Use `resolveField` or `resolveNode`.

---

## Diff-backed fields

A diff-backed field stores the root as full text, then stores descendants as patches from their parent.

For field `a`:

```txt
a@node-0 = full text

a@node-1 = patch(parent a -> node-1 a)

a@node-2 = patch(parent a -> node-2 a)
```

Resolving node `2` means:

```txt
resolved a@node-2 = apply(apply(a@node-0, patch@node-1), patch@node-2)
```

You pass full text to the API. The package chooses the stored representation.

```ts
const added = addChildNode(tree, tree.rootId, {
  a: "new full text for a",
  b: "new full text for b"
});
```

If `a` is configured as `diff`, the package stores a patch.

If `b` is configured as `raw`, the package stores full text.

---

## Raw fields

A raw field stores the full text at every node.

Use raw fields for text that should be immediately readable without replaying patches, or for fields where diff storage does not provide value.

```ts
const schema = {
  fields: {
    title: { storage: "raw" },
    body: { storage: "diff" }
  }
};
```

---

## Creating a tree

```ts
import { createTextTree } from "@replayable-text-tree/core";

const tree = createTextTree(
  {
    fields: {
      context: { storage: "diff" },
      prompt: { storage: "raw" }
    }
  },
  {
    context: "Initial context",
    prompt: "Initial prompt"
  }
);
```

The root must provide exactly one full text value for every schema field.

---

## Adding a child node

```ts
import { addChildNode } from "@replayable-text-tree/core";

const { tree: nextTree, nodeId } = addChildNode(tree, tree.rootId, {
  context: "Changed context",
  prompt: "Changed prompt"
});
```

The input fields must exactly match the schema.

The returned object contains:

```ts
type AddChildNodeResult = {
  tree: TextTree;
  nodeId: NodeId;
};
```

The tree is not mutated. A new tree object is returned.

---

## Editing a field

```ts
import { editNodeField } from "@replayable-text-tree/core";

const editedTree = editNodeField(tree, nodeId, "context", "Edited context");
```

For a diff-backed field, editing works like this:

```txt
1. Resolve the parent text
2. Compare the parent text with the edited full text
3. Generate a patch
4. Store the patch on the edited node
```

For a raw field, the full text is stored directly.

### Editing ancestors

If you edit a diff-backed field on a node that has descendants, descendant diffs are automatically rebased for that field so their previously resolved text remains stable.

Example:

```txt
root -> child -> grandchild
```

If `child.a` is edited, `grandchild.a` still resolves to the same text as before unless you explicitly edit `grandchild.a` too.

---

## Resolving text

### Resolve one field

```ts
import { resolveField } from "@replayable-text-tree/core";

const text = resolveField(tree, nodeId, "context");
```

### Resolve the full node

```ts
import { resolveNode } from "@replayable-text-tree/core";

const node = resolveNode(tree, nodeId);

console.log(node.fields.context);
console.log(node.fields.prompt);
```

Resolved nodes expose full text for every field.

---

## Tree navigation

The tree itself does not store the current reading position.

Keep navigation state separately:

```ts
let currentNodeId = tree.rootId;
```

Then read:

```ts
const currentNode = resolveNode(tree, currentNodeId);
```

Move by assigning a different id:

```ts
currentNodeId = childId;
```

### Structural navigation helpers

```ts
import {
  getAncestors,
  getChildren,
  getParent,
  getPath
} from "@replayable-text-tree/core";

const parent = getParent(tree, nodeId);
const children = getChildren(tree, nodeId);
const ancestors = getAncestors(tree, nodeId);
const path = getPath(tree, nodeId);
```

---

## Browser-like cursor navigation

For back and forward navigation, use `TextTreeCursor`.

```ts
import {
  createTreeCursor,
  getCurrentNode,
  goBack,
  goForward,
  goToChild,
  goToParent
} from "@replayable-text-tree/core";

let cursor = createTreeCursor(tree);

cursor = goToChild(tree, cursor, childId);
console.log(getCurrentNode(tree, cursor).fields.context);

cursor = goToParent(tree, cursor);
cursor = goBack(cursor);
cursor = goForward(cursor);
```

The cursor is separate from the tree. It is session/UI state, not content state.

---

## Branching

Any node may have multiple children.

```ts
const left = addChildNode(tree, parentId, {
  context: "left branch context",
  prompt: "left branch prompt"
});

const right = addChildNode(left.tree, parentId, {
  context: "right branch context",
  prompt: "right branch prompt"
});
```

Both children share the same parent but resolve independently.

```txt
parent
  ├─ left
  └─ right
```

---

## Serialization

The whole tree is JSON-compatible.

```ts
import { serializeTextTree, parseTextTree } from "@replayable-text-tree/core";

const json = serializeTextTree(tree, 2);
const loaded = parseTextTree(json);
```

`parseTextTree` validates the parsed tree before returning it.

---

## Validation

```ts
import { validateTextTree } from "@replayable-text-tree/core";

validateTextTree(tree);
```

Validation checks:

- JSON compatibility
- valid schema
- root existence
- parent/child consistency
- no cycles
- every node has exactly the schema fields
- root fields are raw
- raw fields are stored as raw
- diff fields on descendants are stored as patches
- patches can be applied successfully

---

## JSON compatibility

Allowed values include:

- strings
- numbers
- booleans
- arrays
- plain objects
- `null`

Rejected values include:

- functions
- promises
- streams
- DOM objects
- class instances
- circular references
- `undefined`
- symbols
- bigint
- `NaN` / infinite numbers

---

## API reference

### Tree operations

```ts
createTextTree(schema, rootFields, options?)
addChildNode(tree, parentId, fields, options?)
editNodeField(tree, nodeId, fieldName, newText, options?)
resolveNode(tree, nodeId)
resolveField(tree, nodeId, fieldName)
validateTextTree(tree)
serializeTextTree(tree, space?)
parseTextTree(json)
```

### Structural navigation

```ts
getNode(tree, nodeId)
getParent(tree, nodeId)
getChildren(tree, nodeId)
getAncestors(tree, nodeId)
getPath(tree, nodeId)
```

### Cursor navigation

```ts
createTreeCursor(tree, nodeId?)
getCurrentNode(tree, cursor)
goToNode(tree, cursor, nodeId)
goToParent(tree, cursor)
goToChild(tree, cursor, childId)
goBack(cursor)
goForward(cursor)
```

### Diff helpers

```ts
createLinePatch(oldText, newText)
applyLinePatch(oldText, patch)
lineDiffEngine
```

---

## Design boundaries

This package does not provide:

- React components
- Zustand stores
- Electron persistence
- backend clients
- generation runners
- async job management
- temporary candidates
- UI tab state
- progress reporting

Those systems can consume this package, but they should remain outside the tree model.

---

## Development

```bash
npm install
npm run typecheck
npm test
npm run build
```

The package is intended to be small, deterministic, and easy to test.
