export type DiffEngine<Patch> = {
  createPatch(oldText: string, newText: string): Patch;
  applyPatch(oldText: string, patch: Patch): string;
};
