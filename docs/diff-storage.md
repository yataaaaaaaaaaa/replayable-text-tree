# Diff storage

For a diff-backed field, the root stores the full text. Descendant nodes store a patch from the resolved parent text.

Resolving a field walks from the node toward the root recursively and applies each patch in order.

Editing a diff-backed field compares the resolved parent text with the edited full text and stores a new patch on the edited node.

If an ancestor is edited, descendant patches for that same field are rebased so descendants keep their previously resolved text.
