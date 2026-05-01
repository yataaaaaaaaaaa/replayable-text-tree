# Model

Replayable Text Tree stores a branching tree of nodes.

A schema defines the named text fields. Every node contains exactly those fields.

Fields are stored as either raw text or parent-relative diffs.

The persisted tree is plain JSON and is independent from runtime/UI state.
