/** The ONE untyped boundary in the fake backend: request bodies arrive as text.
 * Everything downstream consumes the typed shape returned here. */
export type JsonValue = string | number | boolean | null | JsonValue[] | { [k: string]: JsonValue };
export type JsonObject = { [k: string]: JsonValue };

export function parseJsonObject(text: string): JsonObject {
  if (!text) return {};
  // eslint-disable-next-line no-restricted-syntax -- JSON.parse is untyped by nature; narrowed right here.
  const parsed: unknown = JSON.parse(text);
  return parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed)
    ? (parsed as JsonObject)
    : {};
}

export const str = (v: JsonValue | undefined): string => (typeof v === 'string' ? v : '');
export const obj = (v: JsonValue | undefined): JsonObject =>
  v !== null && typeof v === 'object' && !Array.isArray(v) ? v : {};
