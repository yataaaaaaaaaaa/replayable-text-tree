import { TextTreeError, errorCodes } from "../model/errors";

const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);

export function assertSafeObjectKey(key: string, label: string): void {
  if (key.length === 0) {
    throw new TextTreeError(errorCodes.invalidSchema, `${label} must not be empty.`);
  }
  if (FORBIDDEN_KEYS.has(key)) {
    throw new TextTreeError(errorCodes.invalidSchema, `${label} uses forbidden key: ${key}`);
  }
}

export function objectKeys<T extends Record<string, unknown>>(value: T): string[] {
  return Object.keys(value);
}
