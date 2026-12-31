import { Link } from "@tanstack/react-router";
import { Gift, X } from "lucide-react";
import { useEffect, useRef } from "react";
import { offers, rupees, site } from "@/config/site";
import { savedToken } from "@/lib/browser";
import { whenLabel, type PublicChallenge } from "@/lib/challenge";
import { Slots } from "./ChallengeCard";
import { useLang } from "./i18n";

const KEY = "mrs-prize-seen", AGAIN = 3 * 86_400_000, WAIT = 6000;

/**
 * Shown once every 3 days, 6 seconds in, to people who haven't taken the quiz. It only exists while the prize is
 * switched on in /admin and slots are really left. "Not now" is as easy to reach as the button.
 */
export function PrizePopup({ c }: { c: PublicChallenge }) {
  const { lang, t } = useLang(), box = useRef<HTMLDialogElement>(null);
  const prize = c.prize, live = !!prize && c.taken < c.slots;
  useEffect(() => {
    if (!live || savedToken()) return;
    try { if (Date.now() - Number(localStorage.getItem(KEY) ?? 0) < AGAIN) return; } catch { return; }
    const id = setTimeout(() => {
      if (document.activeElement?.matches("input, textarea, select")) return; // don't interrupt typing
      try { localStorage.setItem(KEY, String(Date.now())); } catch { /* ignore */ }
      box.current?.showModal();
    }, WAIT);
    return () => clearTimeout(id);
  }, [live]);
  if (!live || !prize) return null;
  const close = () => box.current?.close();
  return (
    <dialog ref={box} aria-labelledby="prize-title" onClick={(e) => { if (e.target === box.current) close(); }} className="prize m-0 mx-auto mt-auto max-h-[92dvh] w-full max-w-[480px] overflow-y-auto rounded-t-3xl bg-night p-0 text-white sm:my-auto sm:rounded-3xl">
      <div className="p-6 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
        <div className="flex items-start justify-between"><span className="grid size-16 place-content-center rounded-2xl bg-sun text-night"><Gift className="size-9" aria-hidden /></span><button aria-label={t("Close")} onClick={close} className="-mr-2 -mt-2 grid size-12 place-content-center"><X aria-hidden /></button></div>
        <h2 id="prize-title" className="mt-4 text-[1.9rem]">{t("One winner gets an {prize}", { prize: prize.name })}</h2>
        {prize.paise > 0 && <p className="mt-1 text-lg font-bold text-sun">{t("Worth {price}", { price: rupees(prize.paise) })}</p>}
        <p className="mt-3">{t("Follow your skin plan for 30 days, then write what you learned. The best entry wins.")}</p>
        <p className="mt-2 font-bold">{t("Starts")} {whenLabel(c.startsAt, lang)}</p>
        <div className="mt-5"><Slots c={c} /></div>
        <Link to="/quiz" onClick={close} className="btn mt-5 !bg-sun !text-night">{t("Take the quiz to join")}</Link>
        <button onClick={close} className="mt-1 min-h-12 w-full font-semibold underline">{t("Not now")}</button>
        <p className="mt-2 text-sm">{t("You join by buying the {price} plan. It isn't a lucky draw.", { price: rupees(offers.plan.paise) })} {site.winnerPaysTax && t("The winner must pay the tax, about 30% of the prize's value, before getting it.")} <Link to="/challenge-rules" onClick={close} className="underline">{t("Challenge rules")}</Link></p>
        {/iphone|ipad|apple/i.test(prize.name) && <p className="mt-2 text-sm" lang="en">Apple is not a participant in or sponsor of this promotion.</p>}
      </div>
    </dialog>
  );
}
