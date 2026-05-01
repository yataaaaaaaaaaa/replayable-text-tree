# Serialization

`TextTree` is designed to be serialized with `JSON.stringify`.

Use `serializeTextTree` before persistence and `parseTextTree` after loading. Both validate the tree structure.

Runtime-only values such as functions, DOM nodes, promises, streams, class instances, and circular references are rejected.
