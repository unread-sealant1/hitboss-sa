/** Recursively removes keys that could be abused for NoSQL injection ($keys, dotted paths). */
export function sanitizeObject<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeObject(item)) as unknown as T;
  }
  if (value && typeof value === "object" && !(value instanceof Date)) {
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      if (key.startsWith("$") || key.includes(".") || key === "__proto__" || key === "constructor" || key === "prototype") {
        continue;
      }
      out[key] = sanitizeObject(val);
    }
    return out as T;
  }
  return value;
}
