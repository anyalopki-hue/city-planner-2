/** A calendar date where the user is, "YYYY-MM-DD". */
export type Day = string;
export const PERIODS = ["morning", "afternoon", "evening"] as const;
export type Period = (typeof PERIODS)[number];
export const EVERY_DAY = 127;

/** One list for the whole app: life spheres on the wheel and groups of habits can share a category. */
export interface Category { id: string; name: string; color: string; sort: number; /** Shown on the Life Balance wheel and in Goals. */ sphere: boolean; /** Offered for habits. */ habits: boolean; archived: boolean }
export interface Project { id: string; name: string; sort: number; archived: boolean }
export interface Sub { id: string; title: string; done: boolean }
export type Box = "inbox" | "anytime" | "someday";
export interface Task {
  id: string; title: string; notes: string; /** Without a date the task waits in its box. */ date: Day | null; box: Box; period: Period | null; time: string | null; minutes: number | null; deadline: Day | null;
  categoryId: string | null; projectId: string | null; tags: string[]; priority: 0 | 1 | 2 | 3; subs: Sub[]; goalId: string | null; /** Minutes before the time. */ remind: number | null; sort: number;
  createdAt: string; doneOn: Day | null; doneAt: string | null; trashedAt: string | null; archived: boolean; seriesId: string | null;
}
export type Rule =
  | { kind: "daily" } | { kind: "weekdays" } | { kind: "days"; days: number } | { kind: "every"; n: number } | { kind: "weekly" } | { kind: "monthly" } | { kind: "lastday" }
  | { kind: "times"; n: number; per: "week" | "month" } | { kind: "after"; n: number };
/** What a repeating task copies into each of its days. */
export type Blueprint = Pick<Task, "title" | "notes" | "period" | "time" | "minutes" | "categoryId" | "projectId" | "tags" | "priority" | "goalId" | "remind"> & { subs: string[] };
export interface Series { id: string; rule: Rule; from: Day; until: Day | null; /** Days that were moved or removed one by one. */ skips: Day[]; base: Blueprint; /** The last day that was already turned into real tasks. */ madeTo: Day | null }

export const HABIT_TYPES = ["check", "count", "duration", "number", "money", "avoid", "flex"] as const;
export type HabitType = (typeof HABIT_TYPES)[number];
/** How often and how much, from this date until the next plan. Past days keep the plan they had. */
export interface HabitPlan { from: Day; every: "day" | "week" | "month"; /** Weekday bitmask for daily habits, Monday = 1, Sunday = 64. */ days: number; /** Times a week or a month. */ times: number; /** What makes one day done; 1 for a simple tick. */ target: number }
export interface Habit {
  id: string; name: string; icon: string; categoryId: string; type: HabitType; unit: string; /** What one tap adds. */ step: number; plans: HabitPlan[]; time: string | null; remind: boolean;
  start: Day; end: Day | null; goalId: string | null; notes: string; sort: number; archivedOn: Day | null; pauses: { from: Day; to: Day | null }[]; trashedAt: string | null;
}
export const GOAL_TYPES = ["number", "money", "steps", "regular", "deadline", "manual"] as const;
export type GoalType = (typeof GOAL_TYPES)[number];
export const HORIZONS = ["day", "week", "month", "quarter", "year", "custom"] as const;
export type Horizon = (typeof HORIZONS)[number];
export interface Goal {
  id: string; title: string; categoryId: string; description: string; why: string; type: GoalType; horizon: Horizon; /** The larger goal this one is a stage of. */ parentId: string | null;
  start: number; target: number; current: number; unit: string; from: Day; due: Day | null; /** How much one finished linked task adds. 0: tasks prepare the goal but never move it by themselves. */ perTask: number;
  notes: string; history: { at: Day; value: number; note: string }[]; doneOn: Day | null; archivedOn: Day | null; trashedAt: string | null; sort: number;
}
export interface Milestone { id: string; goalId: string; title: string; due: Day | null; doneOn: Day | null; sort: number }
export interface EnergyEntry { v: number; log: { at: string; v: number }[] }
export interface JournalEntry { id: string; date: Day; title: string; /** Cleaned HTML with a short list of tags. */ html: string; answers: Record<string, string>; tags: string[]; favorite: boolean; /** Minutes. */ sleep: number | null; files: string[]; createdAt: string; updatedAt: string; trashedAt: string | null }
export interface Attachment { id: string; kind: "photo" | "voice"; type: string; size: number; createdAt: string; seconds?: number }
export type NoteKind = "thought" | "idea" | "note" | "link";
export interface InboxNote { id: string; text: string; kind: NoteKind; createdAt: string }
export interface FocusSession { id: string; taskId: string | null; title: string; date: Day; startedAt: string; minutes: number; finished: boolean; result: string }
export interface Report { id: string; /** "week:2026-12-07", "month:2026-11"... */ key: string; text: string; focus: string[]; updatedAt: string }
export interface Phrase { id: string; /** *Stars* mark the part in italics. */ text: string }
export const OFF_KINDS = ["rest", "sick", "holiday"] as const;
export type OffKind = (typeof OFF_KINDS)[number];
export type Motion = "full" | "calm" | "off";
export interface Settings {
  name: string; tz: string; dateFormat: "dmy" | "mdy" | "iso"; clock: "12" | "24"; /** 0 Sunday, 1 Monday, 6 Saturday. */ weekStart: 0 | 1 | 6; currency: string; /** Where the parts of the day begin. The time before the morning belongs to the evening. */ morning: string; afternoon: string; evening: string;
  notify: boolean; dayReview: string | null; motion: Motion; field: "dusk" | "ember" | "slate"; depth: number;
  phrases: Phrase[]; phraseId: string; pinned: boolean; rotate: boolean; /** Vision blocks that were put away. */ hidden: string[]; metrics: string[]; wheel: "progress" | "satisfaction"; goodEnergy: number; focusMinutes: number;
  /** A small picture, kept as a data address. */ avatar: string; /** Follows the account to other devices; empty: as chosen on this one. */ lang: "" | "en" | "ru"; /** Unfinished tasks move to the new day by themselves. */ carry: boolean; /** The journal locks itself when the app is left for a while. */ lockAway: boolean;
}
export interface Data {
  settings: Settings; categories: Category[]; projects: Project[]; tasks: Task[]; series: Series[]; habits: Habit[]; /** "habitId|day" → amount. */ entries: Record<string, number>;
  goals: Goal[]; milestones: Milestone[]; energy: Record<Day, EnergyEntry>; /** 1 to 5. */ mood: Record<Day, number>; journal: JournalEntry[]; attachments: Attachment[]; notes: InboxNote[]; focus: FocusSession[]; reports: Report[];
  /** "categoryId|day" → 0–100, how content the user is with a sphere. */ satisfaction: Record<string, number>; offDays: Record<Day, OffKind>;
}
export type Key = keyof Data;
export const KEYS: Key[] = ["settings", "categories", "projects", "tasks", "series", "habits", "entries", "goals", "milestones", "energy", "mood", "journal", "attachments", "notes", "focus", "reports", "satisfaction", "offDays"];
