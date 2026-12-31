import { GlassWater, Minus, Plus } from "lucide-react";
import type { Progress } from "@/lib/plan-types";
import { useT } from "./i18n";

const ML = 250;
/** A simple counter. The customer sets the goal; we don't prescribe an amount or claim it changes skin. */
export function Water({ p, day, update }: { p: Progress; day: number; update: (p: Progress) => void }) {
  const t = useT(), n = p.water[day] ?? 0, goal = p.waterGoal;
  const set = (v: number) => update({ ...p, water: { ...p.water, [day]: Math.min(16, Math.max(0, v)) } });
  const litres = (g: number) => ((g * ML) / 1000).toLocaleString("en-IN", { maximumFractionDigits: 2 });
  const round = "grid size-13 shrink-0 place-content-center rounded-full border-2 border-night bg-white";
  return (
    <section aria-labelledby="water" className="mt-6 rounded-3xl bg-[#dff1fb] p-5">
      <h3 id="water" className="flex items-center gap-2 text-lg"><GlassWater className="size-5" aria-hidden />{t("Water")}</h3>
      <div className="mt-3 flex items-center justify-between gap-3">
        <button aria-label={t("Remove a glass")} disabled={!n} className={round} onClick={() => set(n - 1)}><Minus aria-hidden /></button>
        <div className="text-center" aria-live="polite"><p className="font-display text-3xl font-bold">{n} / {goal}</p><p className="text-base">{t("{l} of {g} litres", { l: litres(n), g: litres(goal) })}</p></div>
        <button aria-label={t("Add a glass")} disabled={n >= 16} className={round} onClick={() => set(n + 1)}><Plus aria-hidden /></button>
      </div>
      <div className="mt-4 h-3 overflow-hidden rounded-full bg-white" aria-hidden><div className="h-full rounded-full bg-[#1c7fb8] transition-[width]" style={{ width: `${Math.min(100, (n / goal) * 100)}%` }} /></div>
      {n >= goal && <p className="mt-3 font-bold">{t("Goal reached. Nice work.")}</p>}
      <label className="mt-4 flex flex-wrap items-center justify-between gap-2 font-semibold">{t("Daily goal (250 ml glasses)")}<select className="min-h-11 rounded-xl border-2 border-night/25 bg-white px-3" value={goal} onChange={(e) => update({ ...p, waterGoal: +e.target.value })}>{[4, 5, 6, 7, 8, 9, 10, 11, 12].map((g) => <option key={g}>{g}</option>)}</select></label>
      <p className="mt-2 text-sm">{t("Drink when you're thirsty, and spread it through the day. If a doctor has limited your fluids, follow their advice instead.")}</p>
    </section>
  );
}
