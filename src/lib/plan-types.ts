import type { T } from "./lang";

export type Step = { id: string; title: string; what: string; how: string };
export type GuideRow = { name: string; price: string; look: string; skip: string };
export type Teaser = { label: string; insights: string[]; doctor: boolean };
export type Plan = {
  label: string; days: number; am: Step[]; pm: Step[];
  active: { name: string; why: string; how: string; nights: number } | null;
  phases: { from: number; to: number; title: string; text: string }[];
  buyOrder: string[]; buyNote: string; avoid: string[]; stopIf: string;
  guide: GuideRow[] | null; coaching: boolean;
};

export type Progress = {
  /** When it last changed (ms). The newest copy wins between the phone and the server. */
  at: number;
  /** India date of Day 1, set when the customer taps Start. */
  start: string | null;
  /** Ticked tasks per day number, e.g. {"3": ["am","pm"]}. */
  done: Record<string, string[]>;
  /** Glasses of water per day number, and the daily goal the customer chose. */
  water: Record<string, number>;
  waterGoal: number;
  /** Weekly check-ins per week number. */
  checks: Record<string, { score: number; note: string }>;
};
export const emptyProgress: Progress = { at: 0, start: null, done: {}, water: {}, waterGoal: 8, checks: {} };

/** Active nights in a week that starts on day 8: 1 = first day, 2 = days 1 and 4, 3 = days 1, 3 and 5. */
const activeDays: Record<number, number[]> = { 1: [0], 2: [0, 3], 3: [0, 2, 4] };
export const isActiveNight = (plan: Pick<Plan, "active">, day: number) =>
  !!plan.active && day >= 8 && (activeDays[plan.active.nights] ?? []).includes((day - 8) % 7);

export function tasksFor(plan: Plan, day: number, t: T = (x) => x) {
  const patch = !!plan.active && day >= 5 && day <= 7;
  return [
    { id: "am", label: t("Morning routine"), hint: plan.am.map((s) => s.title).join(", ") },
    { id: "pm", label: t("Night routine"), hint: plan.pm.map((s) => s.title).join(", ") },
    ...(patch ? [{ id: "patch", label: `${t("Patch test:")} ${plan.active!.name}`, hint: t("A small dab behind the ear or inner arm. Don't use it on your face yet.") }] : []),
    ...(isActiveNight(plan, day) ? [{ id: "active", label: `${t("Tonight:")} ${plan.active!.name}`, hint: `${plan.active!.how} ${t("Skip it if the patch test reacted.")}` }] : []),
  ];
}

export function dayNumber(start: string, today: string, days: number) {
  const n = Math.floor((Date.parse(`${today}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`)) / 86_400_000) + 1;
  return Math.min(Math.max(n, 1), days);
}
