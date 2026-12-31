// The app runs on India time everywhere: dates, "today", challenge days, reminders and every
// timestamp shown, whatever timezone the server or the viewer's device is set to.
export const APP_TIME_ZONE = "Asia/Kolkata";

/** Today's date in India as YYYY-MM-DD. */
export function indiaDate(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: APP_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/** Today in India as a Date at 00:00 UTC, for date maths that reads the UTC parts. */
export function indiaToday(now: Date = new Date()): Date {
  return new Date(`${indiaDate(now)}T00:00:00Z`);
}

/** A timestamp in India time, e.g. "29 Dec 2026, 1:05 pm". */
export function formatDateTime(iso: string | Date): string {
  return new Date(iso).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: APP_TIME_ZONE,
  });
}

/** The India date of a timestamp, e.g. "29 Dec 2026" (or "29 December 2026" with long). */
export function formatDate(iso: string | Date, month: "short" | "long" = "short"): string {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month,
    year: "numeric",
    timeZone: APP_TIME_ZONE,
  });
}
