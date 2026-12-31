/** Small wrapper over IndexedDB. The name is this app's own: another planner can live on the same domain. */
const NAME = "planner2", STORES = ["kv", "files", "copies"] as const;
type Store = (typeof STORES)[number];
let opened: Promise<IDBDatabase> | null = null;
function open() {
  return (opened ??= new Promise<IDBDatabase>((ok, no) => {
    const r = indexedDB.open(NAME, 1);
    r.onupgradeneeded = () => { for (const s of STORES) if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s); };
    r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); opened = null; }; ok(r.result); };
    r.onerror = () => { opened = null; no(r.error); }; r.onblocked = () => no(new Error("blocked"));
  }));
}
async function run<T>(store: Store, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T> | void): Promise<T> {
  const db = await open();
  return new Promise((ok, no) => { const t = db.transaction(store, mode), r = fn(t.objectStore(store)); t.oncomplete = () => ok(r?.result as T); t.onerror = () => no(t.error); t.onabort = () => no(t.error ?? new Error("aborted")); });
}
export const db = {
  get: <T>(s: Store, k: string) => run<T | undefined>(s, "readonly", (o) => o.get(k) as IDBRequest<T | undefined>),
  keys: (s: Store) => run<IDBValidKey[]>(s, "readonly", (o) => o.getAllKeys()),
  put: (s: Store, rows: Record<string, unknown>) => run<void>(s, "readwrite", (o) => { for (const k in rows) o.put(rows[k], k); }),
  drop: (s: Store, keys: string[]) => run<void>(s, "readwrite", (o) => { for (const k of keys) o.delete(k); }),
};
/** localStorage may be missing or full: then the app keeps working and says so. */
export const disk = {
  get(k: string) { try { return localStorage.getItem("planner2/" + k); } catch { return null; } },
  set(k: string, v: string) { try { localStorage.setItem("planner2/" + k, v); return true; } catch { return false; } },
  drop(k: string) { try { localStorage.removeItem("planner2/" + k); } catch { /* nothing is stored anyway */ } },
};
