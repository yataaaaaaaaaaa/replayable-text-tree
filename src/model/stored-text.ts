import type { TextPatch } from "./patch";

export type RawStoredText = {
  kind: "raw";
  text: string;
};

export type DiffStoredText = {
  kind: "diff";
  patch: TextPatch;
};

export type StoredText = RawStoredText | DiffStoredText;
