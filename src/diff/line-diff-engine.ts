import { TextTreeError, errorCodes } from "../model/errors";
import type { TextPatch, TextPatchOperation } from "../model/patch";
import type { DiffEngine } from "./diff-engine";

function tokenizeLines(text: string): string[] {
  if (text.length === 0) return [];
  return text.match(/[^\n]*\n|[^\n]+/g) ?? [];
}

function sameLineArray(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  for (let index = 0; index < a.length; index += 1) {
    if (a[index] !== b[index]) return false;
  }
  return true;
}

function pushOp(ops: TextPatchOperation[], op: TextPatchOperation): void {
  if (op.lines.length === 0) return;
  const previous = ops[ops.length - 1];
  if (previous && previous.type === op.type) {
    previous.lines.push(...op.lines);
    return;
  }
  ops.push(op);
}

function buildLcsTable(oldLines: string[], newLines: string[]): number[][] {
  const rows = oldLines.length + 1;
  const cols = newLines.length + 1;
  const table: number[][] = Array.from({ length: rows }, () => Array.from({ length: cols }, () => 0));

  for (let oldIndex = oldLines.length - 1; oldIndex >= 0; oldIndex -= 1) {
    for (let newIndex = newLines.length - 1; newIndex >= 0; newIndex -= 1) {
      table[oldIndex]![newIndex] = oldLines[oldIndex] === newLines[newIndex]
        ? table[oldIndex + 1]![newIndex + 1]! + 1
        : Math.max(table[oldIndex + 1]![newIndex]!, table[oldIndex]![newIndex + 1]!);
    }
  }

  return table;
}

export function createLinePatch(oldText: string, newText: string): TextPatch {
  const oldLines = tokenizeLines(oldText);
  const newLines = tokenizeLines(newText);
  const table = buildLcsTable(oldLines, newLines);
  const ops: TextPatchOperation[] = [];

  let oldIndex = 0;
  let newIndex = 0;

  while (oldIndex < oldLines.length && newIndex < newLines.length) {
    if (oldLines[oldIndex] === newLines[newIndex]) {
      pushOp(ops, { type: "equal", lines: [oldLines[oldIndex]!] });
      oldIndex += 1;
      newIndex += 1;
      continue;
    }

    if (table[oldIndex + 1]![newIndex]! >= table[oldIndex]![newIndex + 1]!) {
      pushOp(ops, { type: "delete", lines: [oldLines[oldIndex]!] });
      oldIndex += 1;
    } else {
      pushOp(ops, { type: "insert", lines: [newLines[newIndex]!] });
      newIndex += 1;
    }
  }

  while (oldIndex < oldLines.length) {
    pushOp(ops, { type: "delete", lines: [oldLines[oldIndex]!] });
    oldIndex += 1;
  }

  while (newIndex < newLines.length) {
    pushOp(ops, { type: "insert", lines: [newLines[newIndex]!] });
    newIndex += 1;
  }

  return { format: "rtt-line-patch-v1", ops };
}

export function applyLinePatch(oldText: string, patch: TextPatch): string {
  if (patch.format !== "rtt-line-patch-v1") {
    throw new TextTreeError(errorCodes.patchMismatch, `Unsupported patch format: ${patch.format}`);
  }

  const oldLines = tokenizeLines(oldText);
  const nextLines: string[] = [];
  let cursor = 0;

  for (const op of patch.ops) {
    if (op.type === "insert") {
      nextLines.push(...op.lines);
      continue;
    }

    const actual = oldLines.slice(cursor, cursor + op.lines.length);
    if (!sameLineArray(actual, op.lines)) {
      throw new TextTreeError(
        errorCodes.patchMismatch,
        `Patch ${op.type} operation does not match the source text at line token ${cursor}.`
      );
    }

    if (op.type === "equal") {
      nextLines.push(...op.lines);
    }

    cursor += op.lines.length;
  }

  if (cursor !== oldLines.length) {
    throw new TextTreeError(
      errorCodes.patchMismatch,
      `Patch did not consume the full source text. Consumed ${cursor} of ${oldLines.length} line tokens.`
    );
  }

  return nextLines.join("");
}

export const lineDiffEngine: DiffEngine<TextPatch> = {
  createPatch: createLinePatch,
  applyPatch: applyLinePatch
};
