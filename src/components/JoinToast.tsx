import { UserRoundCheck, X } from "lucide-react";
import { useEffect, useState } from "react";
import type { PublicChallenge } from "@/lib/challenge";
import { useLang } from "./i18n";

const KEY = "mrs-joins-seen";
const between = (a: number, b: number) => (a + Math.random() * (b - a)) * 1000;
const ago = (iso: string, lang: string) => {
  const mins = Math.max(1, Math.round((Date.now() - Date.parse(iso)) / 60_000)), f = new Intl.RelativeTimeFormat(`${lang}-IN`, { numeric: "always" });
  return mins < 60 ? f.format(-mins, "minute") : mins < 1440 ? f.format(-Math.round(mins / 60), "hour") : f.format(-Math.round(mins / 1440), "day");
};

/**
 * Real joins only: each one is a confirmed payment, shown with its true age, once per visit, and without a name.
 * No joins means no message. Never feed this invented data: fake social proof misleads buyers.
 */
export function JoinToast({ c }: { c: PublicChallenge }) {
  const { lang, t } = useLang(), [at, setAt] = useState<string | null>(null);
  useEffect(() => {
    let seen: string[] = [], timer: ReturnType<typeof setTimeout>;
    try { seen = JSON.parse(sessionStorage.getItem(KEY) ?? "[]") as string[]; } catch { /* ignore */ }
    const queue = c.joins.filter((j) => !seen.includes(j));
    const next = () => {
      if (!queue.length) return;
      if (document.querySelector("dialog[open]")) { timer = setTimeout(next, 5000); return; } // wait for the prize popup
      const j = queue.shift()!; seen.push(j); setAt(j);
      try { sessionStorage.setItem(KEY, JSON.stringify(seen)); } catch { /* ignore */ }
      timer = setTimeout(() => { setAt(null); timer = setTimeout(next, between(15, 35)); }, 6000);
    };
    timer = setTimeout(next, between(10, 18));
    return () => clearTimeout(timer);
  }, [c.joins]);
  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 bottom-[calc(76px+env(safe-area-inset-bottom))] z-10 mx-auto max-w-[480px] px-4">
      {at && <div className="toast pointer-events-auto flex items-center gap-3 rounded-2xl border-2 border-night bg-white py-2 pl-4 pr-1 shadow-lg"><UserRoundCheck className="size-6 shrink-0 text-good" aria-hidden /><p className="min-w-0 flex-1 text-base leading-snug"><strong>{t("Someone took a challenge slot")}</strong><br />{ago(at, lang)}</p><button aria-label={t("Close")} onClick={() => setAt(null)} className="grid size-12 shrink-0 place-content-center"><X className="size-5" aria-hidden /></button></div>}
    </div>
  );
}
