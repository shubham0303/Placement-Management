import mongoose from "mongoose";

/**
 * Validates that a string is a valid MongoDB ObjectId.
 */
export function isValidObjectId(id: string): boolean {
  return mongoose.Types.ObjectId.isValid(id);
}

/**
 * Validates an optional HTTP/HTTPS URL to avoid unsafe schemes.
 */
export function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * Parses a finite number within optional bounds, returning null when invalid.
 */
export function parseBoundedNumber(
  value: unknown,
  min?: number,
  max?: number
): number | null {
  const num = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(num)) {
    return null;
  }
  if (min !== undefined && num < min) {
    return null;
  }
  if (max !== undefined && num > max) {
    return null;
  }
  return num;
}

/**
 * Normalizes a string or string array of comma-separated items into unique trimmed strings.
 */
export function parseStringList(
  value: unknown,
  options: { uppercase?: boolean; maxItems?: number } = {}
): string[] {
  const rawItems = Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : typeof value === "string"
      ? value.split(",")
      : [];

  const seen = new Set<string>();
  const result: string[] = [];

  for (const raw of rawItems) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const normalized = options.uppercase ? trimmed.toUpperCase() : trimmed;
    if (!seen.has(normalized)) {
      seen.add(normalized);
      result.push(normalized);
      if (options.maxItems && result.length >= options.maxItems) {
        break;
      }
    }
  }

  return result;
}
