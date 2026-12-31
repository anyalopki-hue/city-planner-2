import "fake-indexeddb/auto";
/** The few browser parts the store touches, for tests that run without a page. */
const kept = new Map<string, string>(); const g = globalThis as Record<string, unknown>;
const none = () => {}; g.window = globalThis; g.scrollY = 0; g.addEventListener = none; g.removeEventListener = none;
Object.defineProperty(g, "localStorage", { configurable: true, value: { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v), removeItem: (k: string) => void kept.delete(k), key: (i: number) => [...kept.keys()][i] ?? null, get length() { return kept.size; }, clear: () => kept.clear() } });
g.document = { addEventListener: none, hidden: false, documentElement: {} }; g.location = { hash: "", href: "http://localhost/" }; g.history = { pushState: none, replaceState: none }; g.scrollTo = none; g.matchMedia = () => ({ matches: false, addEventListener: none }); g.BroadcastChannel = undefined; delete g.BroadcastChannel;
