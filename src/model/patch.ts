export type TextPatchOperation =
  | { type: "equal"; lines: string[] }
  | { type: "insert"; lines: string[] }
  | { type: "delete"; lines: string[] };

export type TextPatch = {
  format: "rtt-line-patch-v1";
  ops: TextPatchOperation[];
};
