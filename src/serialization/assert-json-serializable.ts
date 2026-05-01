import { TextTreeError, errorCodes } from "../model/errors";
import type { JsonValue } from "../model/json";

function isPlainObject(value: object): boolean {
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

export function assertJsonSerializable(value: unknown, path = "value", seen = new WeakSet<object>()): asserts value is JsonValue {
  if (value === null) return;

  const type = typeof value;
  if (type === "string" || type === "boolean") return;

  if (type === "number") {
    if (!Number.isFinite(value)) {
      throw new TextTreeError(errorCodes.serialization, `${path} must be a finite number.`);
    }
    return;
  }

  if (type === "undefined" || type === "function" || type === "symbol" || type === "bigint") {
    throw new TextTreeError(errorCodes.serialization, `${path} is not JSON-serializable.`);
  }

  if (typeof value === "object") {
    if (seen.has(value)) {
      throw new TextTreeError(errorCodes.serialization, `${path} contains a circular reference.`);
    }
    seen.add(value);

    if (Array.isArray(value)) {
      value.forEach((entry, index) => assertJsonSerializable(entry, `${path}[${index}]`, seen));
      return;
    }

    if (!isPlainObject(value)) {
      throw new TextTreeError(errorCodes.serialization, `${path} must be a plain object.`);
    }

    for (const [key, entry] of Object.entries(value)) {
      assertJsonSerializable(entry, `${path}.${key}`, seen);
    }
  }
}

export function isJsonSerializable(value: unknown): value is JsonValue {
  try {
    assertJsonSerializable(value);
    return true;
  } catch {
    return false;
  }
}
