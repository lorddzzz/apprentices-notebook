/**
 * Stands in for `src/engine/clone.ts` in the studio's bundle only. Same result (shared references
 * stay shared), several times faster: plain assignment instead of property descriptors, which only
 * matter for hostile save files. `tests/studio` replays studio fights on the real one.
 */
export function cloneData<T>(value: T): T {
  const copies = new Map<object, object>();
  const copy = (source: unknown): unknown => {
    if (source === null || typeof source !== 'object') return source;
    const known = copies.get(source);
    if (known) return known;
    if (Array.isArray(source)) {
      const out: unknown[] = new Array(source.length);
      copies.set(source, out);
      for (let i = 0; i < source.length; i++) {
        const v = source[i];
        out[i] = v !== null && typeof v === 'object' ? copy(v) : v;
      }
      return out;
    }
    if (source instanceof Map) {
      const out = new Map<unknown, unknown>();
      copies.set(source, out);
      for (const [k, v] of source) out.set(copy(k), copy(v));
      return out;
    }
    if (source instanceof Set) {
      const out = new Set<unknown>();
      copies.set(source, out);
      for (const v of source) out.add(copy(v));
      return out;
    }
    const out: Record<string, unknown> = {};
    copies.set(source, out);
    const from = source as Record<string, unknown>;
    for (const k of Object.keys(from)) {
      const v = from[k];
      out[k] = v !== null && typeof v === 'object' ? copy(v) : v;
    }
    return out;
  };
  return copy(value) as T;
}
