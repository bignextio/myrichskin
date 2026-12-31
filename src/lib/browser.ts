import type { Progress } from "./plan-types";

const KEY = "mrs-token";
const get = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const set = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* private mode: the link still works */ } };
export const savedToken = () => get(KEY);
export const saveToken = (t: string) => set(KEY, t);

/** Progress is kept on the phone first, so ticks work offline; `dirty` means the server hasn't got it yet. */
export const localProgress = (t: string): { dirty: boolean; progress: Progress } | null => {
  try { return JSON.parse(get(`mrs-progress-${t.slice(0, 12)}`) ?? "null"); } catch { return null; }
};
export const saveLocalProgress = (t: string, progress: Progress, dirty: boolean) => set(`mrs-progress-${t.slice(0, 12)}`, JSON.stringify({ dirty, progress }));

/** Which ad brought them (kept for the visit), plus Meta's own click cookies. No personal details. */
export function adSource(): Record<string, string> {
  const out: Record<string, string> = {};
  try { Object.assign(out, JSON.parse(sessionStorage.getItem("mrs-src") ?? "{}")); } catch { /* ignore */ }
  for (const c of document.cookie.split("; ")) { const [k, v] = c.split("="); if (k === "_fbp" && v) out["fbp"] = v; if (k === "_fbc" && v) out["fbc"] = v; }
  out["lang"] = document.documentElement.lang.slice(0, 2);
  return out;
}
export function rememberSource() {
  const q = new URLSearchParams(location.search), out: Record<string, string> = {};
  for (const k of ["utm_source", "utm_medium", "utm_campaign", "utm_content"]) { const v = q.get(k); if (v) out[k] = v.slice(0, 200); }
  if (Object.keys(out).length) try { sessionStorage.setItem("mrs-src", JSON.stringify(out)); } catch { /* ignore */ }
}

type Fbq = ((...a: unknown[]) => void) & { callMethod?: (...a: unknown[]) => void; queue: unknown[]; loaded: boolean; version: string; push: unknown; disablePushState: boolean };
declare global { interface Window { fbq?: Fbq; _fbq?: Fbq } }

/** Loaded only on the landing, quiz and result pages. The private plan link must never reach Meta. */
export function startPixel() {
  const id = import.meta.env["VITE_META_PIXEL_ID"] as string | undefined;
  if (!id || window.fbq || location.pathname.startsWith("/p/")) return;
  const f = function (...a: unknown[]) { if (f.callMethod) f.callMethod(...a); else f.queue.push(a); } as Fbq;
  Object.assign(f, { queue: [], loaded: true, version: "2.0", push: f, disablePushState: true });
  window.fbq = window._fbq = f;
  const s = document.createElement("script"); s.async = true; s.src = "https://connect.facebook.net/en_US/fbevents.js"; document.head.appendChild(s);
  f("set", "autoConfig", false, id); // no automatic button or form capture on health questions
  f("init", id); f("track", "PageView");
}
export const track = (event: string, data: object = {}, eventID?: string) => window.fbq?.("track", event, data, eventID ? { eventID } : undefined);

type RzpOptions = Record<string, unknown>;
declare global { interface Window { Razorpay?: new (o: RzpOptions) => { open(): void } } }
let script: Promise<void> | null = null;
export function loadRazorpay() {
  if (window.Razorpay) return Promise.resolve();
  return (script ??= new Promise((ok, no) => {
    const s = document.createElement("script"); s.src = "https://checkout.razorpay.com/v1/checkout.js"; s.onload = () => ok();
    s.onerror = () => { script = null; s.remove(); no(new Error("Couldn't load the payment window. Check your connection and try again.")); };
    document.head.appendChild(s);
  }));
}
export const errorText = (e: unknown) => {
  const m = e instanceof Error ? e.message : "";
  if (m.startsWith("[")) try { return (JSON.parse(m) as { message: string }[])[0]?.message ?? ""; } catch { /* fall through */ }
  return !m || /fetch|network/i.test(m) ? "Couldn't connect. Check your internet and try again." : m;
};
