import type { ClockInput } from "../model/options";

export function resolveNow(now?: ClockInput): string {
  if (typeof now === "function") return now();
  if (typeof now === "string") return now;
  return new Date().toISOString();
}
