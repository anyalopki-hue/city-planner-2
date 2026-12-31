import { emptyData, newEntry } from "./doc";
import { type Data, type JournalEntry, type Key, KEYS } from "./types";

/** How a planner is cut into rows for an account, and how two versions of it are put together again. */
export type Kind = Key | "vault";
export type Rows = Record<string, unknown>;
/** What the server is known to hold: the last body this device has seen and its number. */
export interface Base { rev: number; body: unknown | null; /** The row is there, but this app cannot read it; it is left alone. */ odd?: boolean }
export type Bases = Partial<Record<Kind, Record<string, Base>>>;

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
export const LISTS = KEYS.filter((k) => Array.isArray(emptyData()[k])) as Key[];
const isList = (k: Kind) => LISTS.includes(k as Key);

/** jsonb gives the keys back in its own order, so rows are compared by content. */
export function same(a: unknown, b: unknown): boolean {
  if (a === b) return true; if (Array.isArray(a)) return Array.isArray(b) && a.length === b.length && a.every((x, i) => same(x, b[i]));
  if (!isObj(a) || !isObj(b)) return false; const x = Object.keys(a).filter((k) => a[k] !== undefined), y = Object.keys(b).filter((k) => b[k] !== undefined); return x.length === y.length && x.every((k) => k in b && same(a[k], b[k]));
}
/** One section of the planner as rows: a list by the ids of its items, a table and the settings by their keys. */
export function split(kind: Key, value: Data[Key]): Rows { const out: Rows = {}; if (isList(kind)) for (const r of value as { id: string }[]) out[r.id] = r; else for (const k in value as Rows) out[k] = { v: (value as Rows)[k] }; return out; }
export function join(kind: Key, rows: Rows): unknown { if (isList(kind)) return Object.values(rows); const out: Rows = {}; for (const k in rows) if (isObj(rows[k]) && "v" in (rows[k] as Rows)) out[k] = (rows[k] as Rows).v; return out; }

const keyed = (l: unknown[]): string | null => { for (const k of ["id", "at", "from"]) if (l.every((x) => isObj(x) && typeof x[k] === "string")) return k; return null; };
/** Three versions of one value: what both sides started from, and what each made of it. Changes in different places are both kept; in the same place the later one stays. */
export function merge(was: unknown, mine: unknown, theirs: unknown, mineIsLater: boolean, field = ""): unknown {
  if (same(mine, theirs) || same(mine, was)) return theirs; if (same(theirs, was)) return mine;
  // Something that was changed on one side is not lost because the other side removed it.
  if (mine === null || mine === undefined) return isObj(theirs) ? theirs : mineIsLater ? mine : theirs; if (theirs === null || theirs === undefined) return isObj(mine) ? mine : mineIsLater ? mine : theirs;
  if (isObj(mine) && isObj(theirs)) { const w = isObj(was) ? was : {}, out: Rows = {}; for (const k of new Set([...Object.keys(theirs), ...Object.keys(mine)])) { const v = merge(w[k], mine[k], theirs[k], mineIsLater, k); if (v !== undefined) out[k] = v; } return out; }
  if (Array.isArray(mine) && Array.isArray(theirs)) {
    const w = Array.isArray(was) ? was : [], k = keyed([...mine, ...theirs]); if (!k) { if (typeof (mine[0] ?? theirs[0]) !== "string") return mineIsLater ? mine : theirs; const gone = w.filter((x) => !mine.includes(x) || !theirs.includes(x)); return [...new Set([...theirs, ...mine])].filter((x) => !gone.includes(x)); }
    const by = (l: unknown[]) => new Map(l.map((x) => [(x as Rows)[k] as string, x])), a = by(w), b = by(mine), c = by(theirs), out: unknown[] = [], order = mineIsLater ? [...b.keys(), ...c.keys()] : [...c.keys(), ...b.keys()];
    for (const id of new Set(order)) { const v = a.has(id) && ((!b.has(id) && same(c.get(id), a.get(id))) || (!c.has(id) && same(b.get(id), a.get(id)))) ? undefined : !b.has(id) ? c.get(id) : !c.has(id) ? b.get(id) : merge(a.get(id), b.get(id), c.get(id), mineIsLater); if (v !== undefined) out.push(v); }
    return k === "id" ? out : out.sort((x, y) => ((x as Rows)[k]! < (y as Rows)[k]! ? -1 : 1));
  }
  // Words written on two devices at once are both kept, one under the other.
  if (field === "html" && typeof mine === "string" && typeof theirs === "string") return mine.includes(theirs) ? mine : theirs.includes(mine) ? theirs : theirs + mine;
  if (field === "notes" && typeof mine === "string" && typeof theirs === "string") return mine.includes(theirs) ? mine : theirs.includes(mine) ? theirs : `${theirs}\n${mine}`;
  return mineIsLater ? mine : theirs;
}
/** Two devices can both begin the entry of one day. The day keeps a single entry with the words of both; every device arrives at the same one. */
export function oneEntryADay(l: JournalEntry[]): JournalEntry[] {
  const by = new Map<string, JournalEntry[]>(); for (const j of l) if (!j.trashedAt) by.set(j.date, [...(by.get(j.date) ?? []), j]); if (![...by.values()].some((x) => x.length > 1)) return l;
  const gone = new Set<string>(), full = new Map<string, JournalEntry>();
  for (const x of by.values()) if (x.length > 1) { x.sort((a, b) => (a.createdAt + a.id < b.createdAt + b.id ? -1 : 1)); let a = x[0]!; for (const b of x.slice(1)) { gone.add(b.id); const e = newEntry(a.date); a = merge({ ...e, id: a.id, createdAt: a.createdAt }, { ...b, id: a.id, createdAt: a.createdAt, title: a.title || b.title }, a, false) as JournalEntry; } full.set(a.id, { ...a, updatedAt: x.map((j) => j.updatedAt).sort().at(-1)! }); }
  return l.filter((j) => !gone.has(j.id)).map((j) => full.get(j.id) ?? j);
}
/** Puts a planner from this device into an account without touching what the account already holds. */
export function together(account: Data, local: Data, empty: boolean): Data {
  const out: Record<string, unknown> = { ...account }; for (const k of KEYS) { if (k === "settings") { if (empty) out[k] = local[k]; continue; } if (k === "categories" && empty) { out[k] = local[k]; continue; } const a = split(k, account[k]), b = split(k, local[k]); out[k] = join(k, { ...b, ...a }); }
  const d = out as unknown as Data; return { ...d, journal: oneEntryADay(d.journal) };
}
export interface Counts { tasks: number; habits: number; goals: number; entries: number }
export const counts = (d: Data): Counts => ({ tasks: d.tasks.filter((x) => !x.trashedAt).length, habits: d.habits.filter((x) => !x.trashedAt).length, goals: d.goals.filter((x) => !x.trashedAt).length, entries: d.journal.filter((x) => !x.trashedAt).length });
export const isNew = (d: Data) => !KEYS.some((k) => k !== "settings" && k !== "categories" && Object.keys(d[k]).length);
