import { Link } from "@tanstack/react-router";
import { Gift } from "lucide-react";
import { useEffect, useState } from "react";
import { rupees, site } from "@/config/site";
import { whenLabel, type PublicChallenge } from "@/lib/challenge";
import { useLang } from "./i18n";

export function Slots({ c }: { c: PublicChallenge }) {
  const { t } = useLang(), left = Math.max(0, c.slots - c.taken);
  return (
    <div>
      <div className="flex flex-wrap justify-between gap-x-4 font-bold"><span>{left ? t("{left} of {slots} slots left", { left, slots: c.slots }) : t("All slots are taken")}</span><span>{t("{n} joined", { n: c.taken })}</span></div>
      <div role="progressbar" aria-label={t("Slots taken")} aria-valuemin={0} aria-valuemax={c.slots} aria-valuenow={c.taken} className="mt-2 h-4 overflow-hidden rounded-full bg-white/25"><div className="h-full rounded-full bg-sun" style={{ width: `${Math.min(100, (c.taken / c.slots) * 100)}%` }} /></div>
    </div>
  );
}

export function ChallengeCard({ c }: { c: PublicChallenge }) {
  const { lang, t } = useLang();
  const [now, setNow] = useState<number | null>(null); // set in the browser, so the page and server never disagree
  useEffect(() => { setNow(Date.now()); const i = setInterval(() => setNow(Date.now()), 30_000); return () => clearInterval(i); }, []);
  const mins = now === null ? null : Math.max(0, Math.floor((Date.parse(c.startsAt) - now) / 60_000));
  return (
    <section aria-labelledby="challenge" className="rounded-3xl bg-night p-6 text-white">
      <h2 id="challenge" className="text-3xl">{t("The 30-day skin challenge")}</h2>
      <p className="mt-2">{t("Everyone starts together. Follow your plan, tick each day, and write what you learned.")}</p>
      <p className="mt-4 font-bold">{t("Starts")} <span suppressHydrationWarning>{whenLabel(c.startsAt, lang)}</span></p>
      <div className="mt-3 grid grid-cols-3 gap-2 text-center">{[[mins === null ? "–" : Math.floor(mins / 1440), t("days")], [mins === null ? "–" : Math.floor((mins % 1440) / 60), t("hours")], [mins === null ? "–" : mins % 60, t("minutes")]].map(([n, l]) => <div key={l} className="rounded-2xl bg-white/12 py-3"><p className="font-display text-3xl font-bold tabular-nums">{n}</p><p className="text-sm">{l}</p></div>)}</div>
      {c.prize && (
        <div className="mt-5 rounded-2xl bg-sun p-5 text-night">
          <p className="flex items-center gap-2 font-bold"><Gift className="size-5" aria-hidden />{t("Prize for one winner")}</p>
          <p className="mt-1 font-display text-3xl font-bold leading-tight">{c.prize.name}</p>
          {c.prize.paise > 0 && <p className="font-semibold">{t("Worth {price}", { price: rupees(c.prize.paise) })}</p>}
          <p className="mt-3 text-base">{t("Judges pick the best written entry. It isn't a lucky draw, and how your skin looks doesn't count.")} {site.winnerPaysTax && t("The winner must pay the tax, about 30% of the prize's value, before getting it.")}</p>
          {/iphone|ipad|apple/i.test(c.prize.name) && <p className="mt-2 text-sm" lang="en">Apple is not a participant in or sponsor of this promotion.</p>}
        </div>
      )}
      <div className="mt-5"><Slots c={c} /></div>
      {c.taken < c.slots && <Link to="/quiz" className="btn mt-5 !bg-sun !text-night">{t("Take the quiz to join")}</Link>}
      <p className="mt-3 text-sm"><Link to="/challenge-rules" className="inline-block py-2 underline">{t("Challenge rules")}</Link></p>
    </section>
  );
}
