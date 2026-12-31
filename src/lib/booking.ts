import { site } from "@/config/site";
import { indiaDate } from "./datetime";

/** The next bookable days in India time: from tomorrow, for two weeks, without closed days. */
export function openDays(now = new Date()): string[] {
  const start = Date.parse(`${indiaDate(now)}T00:00:00Z`);
  return Array.from({ length: 14 }, (_, i) => new Date(start + (i + 1) * 86_400_000))
    .filter((d) => !(site.appointments.closedDays as readonly number[]).includes(d.getUTCDay())).map((d) => d.toISOString().slice(0, 10));
}
export const dayLabel = (day: string, lang: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString(`${lang}-IN`, { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
