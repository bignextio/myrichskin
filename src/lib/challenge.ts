import { indiaDate } from "./datetime";

export const CHALLENGE_DAYS = 30;
/** Days to log fully before a written entry can win, and days to send it after Day 30. */
export const MIN_DAYS = 24;
export const ENTRY_GRACE = 3;

export type Challenge = { id: number; open: boolean; slots: number; starts_at: string; prize_on: boolean; prize_name: string; prize_paise: number };
export type Entry = { challenge_id: number; slot: number; token: string; joined_at: string; entry: string | null; entered_at: string | null };
/** What visitors see. `taken` is the real number of paid slots. */
export type PublicChallenge = { slots: number; taken: number; /** Times of the latest real joins, newest first. No names. */ joins: string[]; startsAt: string; prize: { name: string; paise: number } | null };
export type MyChallenge = { slot: number; startsAt: string; startDay: string; prize: boolean; entry: string | null };

/** Day 1 is the start date; can be zero or negative before it, and goes past 30 afterwards. */
export const challengeDay = (startDay: string, today: string) => Math.floor((Date.parse(`${today}T00:00:00Z`) - Date.parse(`${startDay}T00:00:00Z`)) / 86_400_000) + 1;
export const canEnter = (day: number) => day >= CHALLENGE_DAYS - 2 && day <= CHALLENGE_DAYS + ENTRY_GRACE;
export const startDay = (iso: string) => indiaDate(new Date(iso));
export const fullDays = (done: Record<string, string[]> | undefined) => Object.entries(done ?? {}).filter(([d, v]) => +d <= CHALLENGE_DAYS && v.includes("am") && v.includes("pm")).length;
/** Date and time are formatted apart: joined, some languages add a case ending that breaks our sentences. */
export function whenLabel(iso: string, lang: string) {
  const d = new Date(iso), tag = `${lang}-IN`, timeZone = "Asia/Kolkata";
  return `${d.toLocaleDateString(tag, { day: "numeric", month: "long", timeZone })}, ${d.toLocaleTimeString(tag, { hour: "numeric", minute: "2-digit", timeZone })}`;
}
