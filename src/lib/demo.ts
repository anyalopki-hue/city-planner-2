import { addDays, range } from "./dates";
import { emptyData, newEntry, newGoal, newHabit, newTask } from "./doc";
import { EVERY_DAY, type Data, type Day, type Habit, type HabitPlan } from "./types";

/** The demo stands still on the afternoon that the video shows: Wednesday, 9 December 2026. */
export const DEMO_DAY = "2026-12-09", DEMO_TIME = "13:54";
const MON = "2026-12-07", TUE = "2026-12-08", WED = DEMO_DAY, JAN = "2026-01-01", SUN = "2026-12-06";
/** The same "random" numbers every time, so that the demo never changes by itself. */
const dice = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
/** Picks exactly n days, a little more often towards the end. */
const some = (a: Day, b: Day, n: number, seed: number) => { const r = dice(seed), l = range(a, b); return l.map((d, i) => [d, r() - (i / l.length) * 0.35] as const).sort((x, y) => x[1] - y[1]).slice(0, n).map((x) => x[0]); };

export function demoData(): Data {
  const d = emptyData();
  d.settings = { ...d.settings, name: "You", metrics: ["tasks", "goals", "habit:read", "habit:vitamin-d", "saved", "goal:books", "energyDays", "journal"], phrases: [...d.settings.phrases, { id: "p2", text: "Small steps, *every* day." }, { id: "p3", text: "I have *time* for what matters." }] };

  // ————— tasks: 62 done this year, 17 of 27 this week —————
  let n = 0; const task = (title: string, date: Day | null, v: Parameters<typeof newTask>[0] = {}, done = false) => { n++; d.tasks.push(newTask({ id: `t${n}`, title, date, box: "anytime", categoryId: "life", sort: n * 10, createdAt: `${date ?? SUN}T07:00:00.000Z`, ...(done ? { doneOn: date, doneAt: `${date}T${String(date === WED ? 7 + (n % 7) : 8 + (n % 10)).padStart(2, "0")}:${String((n * 7) % 53).padStart(2, "0")}:00.000Z` } : {}), ...v })); };
  const before = ["Send the invoice", "Book the dentist", "Renew the passport", "Order new lenses", "Edit the travel reel", "Plan the weekend", "Return the parcel", "Call Mom", "Back up the photos", "Pay the rent", "Print the portfolio", "Buy a birthday gift", "Clean the desk", "Write to the landlord", "Prepare the slides", "Update the budget", "Water the plants", "Choose the frames"];
  const cats = ["life", "money", "health", "creative", "travel"], days = [...some("2026-10-01", "2026-10-31", 12, 5), ...some("2026-11-01", "2026-11-30", 26, 9), ...some("2026-12-01", SUN, 5, 4)].sort(); days.push("2026-11-12", "2026-12-04");
  days.sort().forEach((x, i) => task(before[i % before.length]!, x, { categoryId: cats[(i * 3) % 5]!, period: (["morning", "afternoon", "evening"] as const)[i % 3]! }, true));
  for (const x of ["Send the draft to Leo", "Groceries for the week", "Pay the phone bill", "Reply to the gallery"]) task(x, MON, { period: "morning" }, true);
  for (const x of ["Pick up the dry cleaning", "Film the kitchen scene", "Transfer the deposit", "Answer the emails"]) task(x, TUE, { period: "afternoon" }, true);
  for (const x of ["Make the bed", "Answer the landlord", "Review the storyboard", "Send the contract", "Book the train", "Stretch before work", "Pay the internet bill", "Order the prints", "Lunch with Nina"]) task(x, WED, { period: "morning" }, true);
  task("Call the framing shop", WED, { period: "morning" }); task("Reply to Maria about Saturday", WED, { period: "afternoon" }); task("Export the reel", WED, { period: "afternoon", categoryId: "creative" });
  task("Yoga, 20 minutes", WED, { period: "evening", time: "19:30", priority: 2 }); task("Read 20 pages", WED, { period: "evening" }); task("Morning pages", WED, { period: "evening" }); task("Call the framing shop", WED, { period: "evening" }); task("Call the framing shop", WED, { period: "evening" });
  task("Pick up the frames", "2026-12-10", { period: "afternoon", minutes: 45, deadline: "2026-12-12" });
  d.series.push({ id: "studio", rule: { kind: "weekly" }, from: "2026-12-11", until: null, skips: [], madeTo: null, base: { title: "Tidy the studio", notes: "", period: "morning", time: "10:00", minutes: 60, categoryId: "life", projectId: null, tags: ["home"], priority: 0, goalId: null, remind: null, subs: ["Desk", "Shelves", "Lights"] } });
  d.projects.push({ id: "home", name: "Apartment", sort: 0, archived: false }, { id: "lisbon", name: "Lisbon trip", sort: 1, archived: false });
  task("Compare flights to Lisbon", "2026-12-15", { categoryId: "travel", projectId: "lisbon", period: "afternoon", minutes: 40, goalId: "countries", tags: ["trip"] }); task("Ask Leo about the apartment in Alfama", "2026-12-18", { categoryId: "travel", projectId: "lisbon", tags: ["trip"] });
  task("Find a rug for the hall", null, { projectId: "home", tags: ["home"] }); task("Learn to bake sourdough", null, { box: "someday", categoryId: "creative" }); task("Idea: a series about morning light", null, { box: "inbox", categoryId: "creative" });

  // ————— habits: this week as in the video —————
  const plan = (v: Partial<HabitPlan> = {}): HabitPlan => ({ from: JAN, every: "day", days: EVERY_DAY, times: 1, target: 1, ...v }), weekly = (times: number) => plan({ every: "week", times });
  const habit = (id: string, name: string, icon: string, categoryId: string, plans: HabitPlan, week: Day[], past: number, seed: number, v: Partial<Habit> = {}) => { d.habits.push(newHabit({ id, name, icon, categoryId, start: JAN, plans: [plans], sort: d.habits.length, ...v })); for (const x of [...some(JAN, SUN, past, seed), ...week]) d.entries[`${id}|${x}`] = plans.target; };
  habit("water", "Water", "glass", "health", plan({ target: 8 }), [MON, TUE], 188, 1, { type: "count", unit: "glasses" }); habit("gym", "Gym", "dumbbell", "health", weekly(3), [TUE], 118, 2); habit("stretch", "Stretch", "lotus", "health", weekly(2), [TUE, WED], 84, 3);
  habit("read", "Read 10 pages", "book", "mind", plan(), [MON, TUE, WED], 194, 4); habit("english", "English", "globe", "mind", weekly(3), [MON, TUE, WED], 121, 5); habit("reel", "Film a reel", "camera", "mind", weekly(2), [MON, TUE], 72, 6);
  habit("savings", "Move money to savings", "piggy", "money", weekly(1), [TUE], 41, 7, { goalId: "save" }); habit("no-spend", "No-spend day", "ban", "money", weekly(2), [MON], 33, 8, { type: "avoid", goalId: "no-spend" });
  habit("vitamin-d", "Vitamin D", "pill", "vitamins", plan(), [MON, TUE], 192, 9); habit("magnesium", "Magnesium", "tablet", "vitamins", plan(), [MON, TUE], 171, 10);
  const r = dice(77); for (const x of range("2026-09-01", SUN)) if (!d.entries[`water|${x}`]) d.entries[`water|${x}`] = 3 + Math.floor(r() * 5);

  // ————— goals: 83, 33, 78, 40 and 21 percent —————
  const goal = (id: string, title: string, categoryId: string, v: Parameters<typeof newGoal>[0] extends infer T ? Partial<T> : never) => d.goals.push(newGoal({ id, title, categoryId, from: JAN, due: "2026-12-31", sort: d.goals.length, ...v }));
  const steps = (goalId: string, l: [string, Day | null][]) => l.forEach(([title, doneOn], i) => d.milestones.push({ id: `${goalId}-${i}`, goalId, title, due: null, doneOn, sort: i }));
  const path = (l: [Day, number][]) => l.map(([at, value]) => ({ at, value, note: "" }));
  goal("run", "Run 5 km without stopping", "health", { type: "number", target: 5, current: 5, unit: "km", doneOn: "2026-09-20", history: path([["2026-04-05", 1.5], ["2026-06-14", 3], ["2026-08-02", 4], ["2026-09-20", 5]]) });
  goal("workouts", "100 strong workouts", "health", { type: "number", target: 100, current: 66, unit: "workouts", why: "To feel light and steady every morning.", history: path([["2026-03-01", 12], ["2026-05-01", 25], ["2026-07-01", 38], ["2026-09-01", 49], ["2026-11-01", 60], ["2026-12-05", 66]]) });
  goal("countries", "Three new countries", "travel", { type: "steps" }); steps("countries", [["Georgia", "2026-05-18"], ["Portugal", null], ["Japan", null]]);
  goal("weekends", "Six weekends out of town", "travel", { type: "number", target: 6, current: 2, unit: "weekends", history: path([["2026-06-07", 1], ["2026-10-11", 2]]) });
  goal("home", "Make the apartment feel like home", "life", { type: "steps" }); steps("home", [["Paint the bedroom", "2026-03-22"], ["Find a dining table", "2026-06-30"], ["Good light in the studio", "2026-10-17"], ["Frame and hang the photos", null]]);
  goal("dinners", "Ten dinners with friends", "life", { type: "number", target: 10, current: 8, unit: "dinners", history: path([["2026-02-14", 1], ["2026-04-20", 3], ["2026-07-11", 5], ["2026-09-26", 7], ["2026-11-21", 8]]) });
  goal("save", "Save $10,000", "money", { type: "money", target: 10000, current: 4600, why: "A calm half year of freedom.", history: path([["2026-01-31", 300], ["2026-02-28", 700], ["2026-03-31", 1100], ["2026-04-30", 1500], ["2026-05-31", 1900], ["2026-06-30", 2200], ["2026-07-31", 2600], ["2026-08-31", 3000], ["2026-09-30", 3500], ["2026-10-31", 4000], ["2026-11-30", 4500], ["2026-12-08", 4600]]) });
  goal("no-spend", "100 no-spend days", "money", { type: "regular", target: 100, unit: "days" });
  goal("books", "Read 12 books", "creative", { type: "number", target: 12, current: 2, unit: "books read", history: path([["2026-05-24", 1], ["2026-10-04", 2]]) });
  goal("project", "Publish a photo series", "creative", { type: "steps" }); steps("project", [["Choose a theme", "2026-08-23"], ["Shoot 30 frames", null], ["Edit the best twelve", null], ["Show it to people", null]]);
  goal("lisbon", "Plan the Lisbon trip", "travel", { type: "steps", horizon: "month", parentId: "countries", from: "2026-12-01" }); steps("lisbon", [["Choose the dates", "2026-12-03"], ["Book flights", null], ["Book a place", null]]);

  // ————— energy: 80, 65 and 95 this week, 70 on average, 36 good days —————
  const good = new Set(some("2026-09-28", SUN, 34, 21)), hi = [75, 80, 85, 80, 75, 90, 80], lo = [60, 65, 55, 60, 65, 50, 60]; let a = 0, b = 0;
  for (const x of range("2026-09-28", SUN)) { const v = good.has(x) ? hi[a++ % 7]! : lo[b++ % 7]!; d.energy[x] = { v, log: [{ at: `${x}T08:10:00.000Z`, v }] }; }
  for (const [x, v] of [[MON, 80], [TUE, 65], [WED, 95]] as const) d.energy[x] = { v, log: [{ at: `${x}T08:10:00.000Z`, v }] };

  // ————— journal: 18 days —————
  const lines = ["Woke up before the alarm. Quiet coffee, no phone until nine.", "Shot the window light for an hour. Three frames I actually like.", "A slow day, and that was fine.", "Dinner at Nina's. We laughed about the old apartment.", "Finished the storyboard. It is simpler now, and better.", "Rain all day. Read forty pages instead of ten.", "Gym after a week off. Heavy legs, light head.", "Said no to a project that was not mine. Relief.", "Walked home along the river.", "Moved money to savings before I could think about it.", "The reel went well. People wrote kind things.", "Too many meetings. Tomorrow starts with the camera.", "Found the table for the hall, finally.", "Called Mom. She sent the recipe.", "English lesson: spoke for half an hour without switching.", "Early night.", "Planned Lisbon with a map and a pencil.", "Tuesday was softer than Monday. Tidied the desk, made soup."];
  const when = [...some("2026-10-05", "2026-12-05", 17, 31).sort(), TUE]; when.forEach((x, i) => { const at = `${x}T20:30:00.000Z`; d.journal.push({ ...newEntry(x), id: `j${i}`, html: `<p>${lines[i]}</p>`, favorite: i === 1 || i === 7, tags: i % 5 === 1 ? ["work"] : i % 5 === 3 ? ["friends"] : [], sleep: 400 + ((i * 37) % 110), createdAt: at, updatedAt: at }); d.mood[x] = [4, 5, 3, 5, 4, 3, 4, 4, 4, 4, 5, 2, 4, 5, 4, 3, 5, 4][i]!; });
  for (const [x, m, title] of [["2026-11-18", 50, "Prepare the slides"], ["2026-11-25", 25, "Edit the travel reel"], ["2026-12-03", 45, "Print the portfolio"], [MON, 25, "Send the draft to Leo"]] as const) d.focus.push({ id: `f${x}`, taskId: null, title, date: x, startedAt: `${x}T09:00:00.000Z`, minutes: m, finished: true, result: "" });
  for (const [c, l] of Object.entries({ health: [60, 70, 80], travel: [40, 45, 45], life: [65, 70, 75], money: [50, 50, 60], creative: [70, 60, 55] })) (["2026-06-30", "2026-09-30", "2026-12-01"] as const).forEach((x, i) => (d.satisfaction[`${c}|${x}`] = l[i]!));
  d.notes.push({ id: "n1", text: "Ask the framing shop about museum glass", kind: "thought", createdAt: `${WED}T09:12:00.000Z` });
  return d;
}
export const addDay = addDays;
