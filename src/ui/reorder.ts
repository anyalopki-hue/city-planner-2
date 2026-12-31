/** Moves one entry of a list up or down. */
export function shift<T>(l: T[], i: number, by: number): T[] { const j = i + by; if (j < 0 || j >= l.length) return l; const out = [...l]; [out[i], out[j]] = [out[j]!, out[i]!]; return out; }
