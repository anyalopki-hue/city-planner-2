import { readdirSync, readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { RU, RU_PLURAL } from "../../src/lib/ru";

const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? files(`${dir}/${f.name}`) : /\.(svelte|ts)$/.test(f.name) && !/^(ru|demo|parse|curve)\.ts$/.test(f.name) ? [`${dir}/${f.name}`] : []));
const text = files("src").map((f) => readFileSync(f, "utf8"));
/** The text between the brackets of every call, with strings skipped properly. */
function calls(s: string, name: string): string[] { const out: string[] = [], re = new RegExp(`(?<![\\w.$])${name}\\(`, "g"); for (let m; (m = re.exec(s)); ) { let i = m.index + m[0].length, d = 1; const a = i; while (d && i < s.length) { const c = s[i]!; if (c === '"' || c === "'" || c === "`") { i++; while (s[i] !== c) i += s[i] === "\\" ? 2 : 1; } else if ("([{".includes(c)) d++; else if (")]}".includes(c)) d--; i++; } out.push(s.slice(a, i - 1)); } return out; }
const strings = (s: string) => [...s.matchAll(/"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)'/g)].map((m) => m[1] ?? m[2]!);
const first = (s: string) => { let d = 0; for (let i = 0; i < s.length; i++) { const c = s[i]!; if (c === '"' || c === "'" || c === "`") { i++; while (s[i] !== c) i += s[i] === "\\" ? 2 : 1; } else if ("([{".includes(c)) d++; else if (")]}".includes(c)) d--; else if (c === "," && !d) return s.slice(0, i); } return s; };

test("every text has a Russian version", () => {
  const missing = new Set<string>(); for (const s of text) for (const c of calls(s, "t")) for (const k of strings(first(c))) if (!(k in RU) && !/^[a-z]+$/.test(k) && k.length > 1) missing.add(k); expect([...missing]).toEqual([]);
});
test("names kept in tables have a Russian version", () => {
  const want = ["Health", "Travel", "Life", "Money", "Creative", "Mind", "Vitamins supplements", "Hard", "Down", "Even", "Good", "Bright", "Personal", "Account", "Look", "Look and motion", "Categories", "Projects", "Notifications", "Privacy", "Data", "Data and copies", "Morning from", "Afternoon from", "Evening from", "Bold", "Italic", "Heading", "List", "Numbered list", "Quote", "Upcoming", "Overdue", "Completed", "Trash", "Own dates", "Tick", "Count", "Minutes", "Number", "Stay away", "Flexible", "Regular", "By a date", "By feel", "Thought", "Idea", "Link", "tasks done", "goals reached", "saved", "good-energy days", "days of journaling", "average energy", "in focus", "habits kept", "Take it slow. Essentials are enough.", "What was good today?", "What should I do now?"];
  const why = /const m: Record<string, string> = \{(.*?)\};/s.exec(readFileSync("src/lib/cloud.svelte.ts", "utf8"))![1]!; expect([...want, ...strings(why)].filter((k) => !(k in RU))).toEqual([]);
});
test("every counted word has three Russian forms", () => {
  const missing = new Set<string>(); for (const s of text) for (const n of ["count", "word"]) for (const c of calls(s, n)) { const l = strings(c.slice(first(c).length)); for (const k of l) if (!(k in RU_PLURAL)) missing.add(k); } for (const s of text) for (const m of s.matchAll(/"number", "([^"]+)"/g)) if (!(m[1]! in RU_PLURAL) && m[1] !== "money") missing.add(m[1]!); expect([...missing]).toEqual([]);
});
test("placeholders are the same in both languages", () => { const p = (s: string) => [...s.matchAll(/\{\w+\}/g)].map((m) => m[0]).sort().join(); expect(Object.entries(RU).filter(([a, b]) => p(a) !== p(b))).toEqual([]); });
