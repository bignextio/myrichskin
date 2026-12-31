import { createFileRoute } from "@tanstack/react-router";
import { CalendarCheck, Check, MessageCircle, MessageCircleHeart, Moon, NotebookPen, ShoppingBag, Smile, Sun } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { LangSelect, useLang, useT } from "@/components/i18n";
import { Install } from "@/components/Install";
import { Water } from "@/components/Water";
import { Weather } from "@/components/Weather";
import { TabBar, tabClass, TabIcon } from "@/components/TabBar";
import { Logo } from "@/components/Shell";
import { whatsappLink } from "@/config/site";
import { getPlan, saveProgress, sendEntry } from "@/lib/api";
import { localProgress, saveLocalProgress, saveToken } from "@/lib/browser";
import { indiaDate } from "@/lib/datetime";
import { dayNumber, emptyProgress, tasksFor, type Plan, type Progress, type Step } from "@/lib/plan-types";
import { langs } from "@/lib/lang";
import { canEnter, challengeDay, fullDays, MIN_DAYS, whenLabel, type MyChallenge } from "@/lib/challenge";
import { Message } from "@/router";

export const Route = createFileRoute("/p/$token")({
  loader: async ({ params }) => (/^[0-9a-f]{48}$/.test(params.token) ? getPlan({ data: { token: params.token } }) : null),
  head: ({ params }) => ({
    meta: [{ title: "My skin plan | myrichskin" }, { name: "robots", content: "noindex" }, { name: "referrer", content: "no-referrer" }],
    links: [{ rel: "manifest", crossOrigin: "use-credentials" as const, href: `/api/manifest/${params.token}` }],
  }),
  component: Page,
});

function Page() {
  const data = Route.useLoaderData();
  const { token } = Route.useParams();
  return data ? <PlanApp token={token} {...data} /> : <Message title="This plan isn't available" text="The link may be incomplete, or the payment hasn't been confirmed yet. Try “My plan” on the home page in a few minutes." />;
}

type Tab = "Today" | "Routine" | "Check-in" | "Guide";
const icons = { Today: CalendarCheck, Routine: NotebookPen, "Check-in": Smile, Guide: ShoppingBag } as const;

function PlanApp({ token, name, plan, progress: fromServer, challenge }: { token: string; name: string; plan: Plan; progress: Progress; challenge: MyChallenge | null }) {
  const { lang, t } = useLang();
  const [tab, setTab] = useState<Tab>("Today");
  const [own, setP] = useState<Progress>(fromServer);
  const [synced, setSynced] = useState(true);
  const [today, setToday] = useState<string | null>(null);

  const sync = useCallback(async (progress: Progress) => {
    try { const r = await saveProgress({ data: { token, progress } }); if (r.ok) { saveLocalProgress(token, progress, false); setSynced(true); return; } } catch { /* offline */ }
    setSynced(false);
  }, [token]);
  const update = (changed: Progress) => { const next = { ...changed, at: Date.now() }; setP(next); saveLocalProgress(token, next, true); void sync(next); };

  useEffect(() => {
    saveToken(token); setToday(indiaDate());
    const local = localProgress(token);
    if (local && local.progress.at > fromServer.at) { setP({ ...emptyProgress, ...local.progress }); if (local.dirty) void sync(local.progress); } // offline ticks, or an old saved page
    const flush = () => { const l = localProgress(token); if (l?.dirty) void sync(l.progress); };
    const wake = () => { if (document.visibilityState === "visible") { setToday(indiaDate()); flush(); } };
    addEventListener("online", flush); document.addEventListener("visibilitychange", wake);
    // The first visit happens before the offline worker is in charge, so hand it this page and its files.
    void navigator.serviceWorker?.ready.then((r) => r.active?.postMessage({ type: "save", urls: [location.origin + location.pathname, ...performance.getEntriesByType("resource").map((x) => x.name).filter((u) => u.startsWith(`${location.origin}/assets/`))] }));
    return () => { removeEventListener("online", flush); document.removeEventListener("visibilitychange", wake); };
  }, [token, sync]); // fromServer is read once, on open

  // Everyone in a challenge shares its Day 1, whatever the phone saved.
  const begun = !!challenge && !!today && Date.now() >= Date.parse(challenge.startsAt);
  const p = challenge ? { ...own, start: begun ? challenge.startDay : null } : own;
  const day = p.start && today ? dayNumber(p.start, today, plan.days) : 0;
  const tabs: Tab[] = ["Today", "Routine", "Check-in", ...(plan.guide ? ["Guide" as const] : [])];
  return (
    <div className="pb-28">
      <header className="bg-sun"><div className="wrap pb-6 pt-4">
        <div className="flex items-center justify-between gap-3"><Logo /><LangSelect /></div>
        <p className="mt-5 font-semibold">{name ? t("{name}'s plan", { name: name.split(" ")[0]! }) : t("Your plan")}</p>
        <h1 className="text-[1.75rem]">{plan.label}</h1>
      </div></header>
      {!synced && <p role="status" className="bg-night py-2 text-center text-sm text-white">{t("Offline. Your ticks are saved on this phone.")}</p>}
      <main className="wrap pt-6">
        {tab === "Today" && <Today {...{ plan, p, day, today, update, token, challenge }} />}
        {tab === "Routine" && <Routine plan={plan} />}
        {tab === "Check-in" && challenge?.prize && today && <EntryForm token={token} c={challenge} day={challengeDay(challenge.startDay, today)} full={fullDays(p.done)} />}
        {tab === "Check-in" && <CheckIn {...{ plan, p, day, update }} />}
        {tab === "Guide" && plan.guide && <Guide rows={plan.guide} />}
      </main>
      <TabBar label={t("Your plan")}>
        {tabs.map((x) => { const Icon = icons[x]; return <button key={x} aria-current={x === tab ? "page" : undefined} onClick={() => { setTab(x); scrollTo(0, 0); }} className={tabClass(x === tab)}><TabIcon on={x === tab}><Icon className="size-5" aria-hidden /></TabIcon>{t(x)}</button>; })}
        <a href="/chat" className={tabClass(false)}><TabIcon on={false}><MessageCircleHeart className="size-5" aria-hidden /></TabIcon>{t("Mira")}</a>
      </TabBar>
    </div>
  );
}

type Shared = { plan: Plan; p: Progress; day: number; update: (p: Progress) => void };

function Today({ plan, p, day, today, update, token, challenge }: Shared & { today: string | null; token: string; challenge: MyChallenge | null }) {
  const { lang, t } = useLang();
  const [picked, setPicked] = useState<number | null>(null);
  if (!p.start) return (
    <>
      <h2 className="text-2xl">{t("Get these first")}</h2>
      {plan.buyOrder.length ? <ol className="mt-3 list-decimal space-y-2 pl-6 marker:font-bold">{plan.buyOrder.map((b) => <li key={b}>{b}</li>)}</ol> : <p className="mt-3">{t("You already have every type of product this plan needs. Check them against the Routine tab.")}</p>}
      <p className="mt-4 rounded-2xl bg-sun-soft p-4">{plan.buyNote}</p>
      {challenge ? <div className="mt-6 rounded-3xl bg-night p-5 text-white"><p className="font-display text-2xl font-bold">{t("You have slot {n}", { n: challenge.slot })}</p><p className="mt-1"><span suppressHydrationWarning>{t("Day 1 opens here on {date}. Use the time to get your products.", { date: whenLabel(challenge.startsAt, lang) })}</span></p></div>
        : <button className="btn mt-6" disabled={!today} onClick={() => update({ ...p, start: today })}>{t("Start Day 1 today")}</button>}
      <div className="mt-8"><Weather /></div>
      <SaveIt token={token} />
    </>
  );
  const shown = picked ?? day;
  const done = p.done[shown] ?? [];
  const phase = plan.phases.find((x) => shown >= x.from && shown <= x.to);
  const tick = (id: string) => update({ ...p, done: { ...p.done, [shown]: done.includes(id) ? done.filter((x) => x !== id) : [...done, id] } });
  const first = Math.floor((day - 1) / 30) * 30 + 1;
  const total = Object.values(p.done).filter((d) => d.includes("am") && d.includes("pm")).length;
  return (
    <>
      <h2 className="text-2xl">{t("Day {day} of {days}", { day: shown, days: plan.days })}</h2>
      {phase && <p className="mt-1"><strong>{phase.title}.</strong> {phase.text}</p>}
      <div className="mt-5 grid gap-3">{tasksFor(plan, shown, t).map((x) => {
        const on = done.includes(x.id), night = x.id !== "am";
        return (
          <button key={x.id} role="checkbox" aria-checked={on} onClick={() => tick(x.id)} className={`flex items-center gap-4 rounded-2xl p-5 text-left ${night ? "bg-night text-white" : "bg-sun"}`}>
            {night ? <Moon className="shrink-0" aria-hidden /> : <Sun className="shrink-0" aria-hidden />}
            <span className="flex-1"><span className={`block text-lg font-bold ${on ? "line-through" : ""}`}>{x.label}</span><span className="block text-base">{x.hint}</span></span>
            <span className={`grid size-8 shrink-0 place-content-center rounded-full border-2 ${night ? "border-white" : "border-night"} ${on ? (night ? "bg-white text-night" : "bg-night text-white") : ""}`}>{on && <Check className="size-5" aria-hidden />}</span>
          </button>
        );
      })}</div>
      <Water p={p} day={shown} update={update} />
      <div className="mt-6"><Weather /></div>
      <h3 className="mt-8 text-lg">{t("Full days done: {n}", { n: total })}</h3>
      <div className="mt-3 grid grid-cols-6 gap-2">{Array.from({ length: Math.min(30, plan.days - first + 1) }, (_, i) => first + i).map((n) => {
        const d = p.done[n] ?? [], full = d.includes("am") && d.includes("pm");
        return <button key={n} disabled={n > day} aria-pressed={n === shown} aria-label={`${n}${full ? " ✓" : ""}`} onClick={() => setPicked(n)} className={`h-11 rounded-xl border-2 font-bold ${n === shown ? "border-night" : "border-transparent"} ${full ? "bg-sun" : "bg-night-soft"}`}>{n}</button>;
      })}</div>
      <SaveIt token={token} />
    </>
  );
}

function SaveIt({ token }: { token: string }) {
  const { lang, t } = useLang();
  const [link, setLink] = useState("");
  useEffect(() => {
    setLink(`https://wa.me/?text=${encodeURIComponent(`${t("My myrichskin plan (private link):")} ${location.origin}/p/${token}?lang=${lang}`)}`);
  }, [token, lang, t]);
  return (
    <section className="mt-10 border-t border-line pt-6">
      <h3 className="text-lg">{t("Keep your plan handy")}</h3>
      <div className="mt-3 grid gap-3">
        <Install />
        <a className="btn-light" href={link} target="_blank" rel="noreferrer"><MessageCircle className="size-5" aria-hidden />{t("Save link on WhatsApp")}</a>
      </div>
      <p className="mt-3 text-sm text-muted">{t("Anyone with your link can see your plan, so send it only to yourself.")}</p>
    </section>
  );
}

const Steps = ({ steps }: { steps: Step[] }) => <ol className="mt-4 space-y-4">{steps.map((s, i) => <li key={s.id}><p className="font-bold">{i + 1}. {s.what}</p><p className="text-base">{s.how}</p></li>)}</ol>;

function Routine({ plan }: { plan: Plan }) {
  const t = useT();
  return (
    <>
      <section className="rounded-3xl bg-sun p-5"><h2 className="flex items-center gap-2 text-xl"><Sun aria-hidden />{t("Morning")}</h2><Steps steps={plan.am} /></section>
      <section className="mt-4 rounded-3xl bg-night p-5 text-white"><h2 className="flex items-center gap-2 text-xl"><Moon aria-hidden />{t("Night")}</h2><Steps steps={plan.pm} />
        {plan.active && <div className="mt-5 border-t border-white/30 pt-4"><p className="font-bold">{t("From day 8, nights a week: {n}", { n: plan.active.nights })}<br />{plan.active.name}</p><p className="mt-1 text-base">{plan.active.why} {plan.active.how}</p></div>}
      </section>
      <h2 className="mt-8 text-xl">{t("Avoid")}</h2><ul className="mt-2 list-disc space-y-2 pl-5">{plan.avoid.map((a) => <li key={a}>{a}</li>)}</ul>
      <p className="mt-6 rounded-2xl border-2 border-bad p-4">{plan.stopIf}</p>
      <h2 className="mt-8 text-xl">{t("How the {days} days work", { days: plan.days })}</h2>
      <dl className="mt-2 divide-y divide-line">{plan.phases.map((x) => <div key={x.from} className="py-3"><dt className="font-bold">{t("Days {from} to {to}: {title}", { from: x.from, to: x.to, title: x.title })}</dt><dd className="text-base">{x.text}</dd></div>)}</dl>
    </>
  );
}

// The team reads check-ins in English, with the customer's language noted at the end.
const langName = (l: string) => langs.find(([c]) => c === l)?.[1] ?? l;
export const faces = ["Much worse", "Worse", "Same", "Better", "Much better"];

function CheckIn({ plan, p, day, update }: Shared) {
  const { lang, t } = useLang();
  const week = Math.ceil(day / 7), saved = p.checks[week];
  const [score, setScore] = useState(saved?.score ?? 0), [note, setNote] = useState(saved?.note ?? ""), [ok, setOk] = useState(false);
  if (!p.start) return <p>{t("Start Day 1 on the Today tab. Your weekly check-in opens after that.")}</p>;
  const past = Object.entries(p.checks).sort(([a], [b]) => +b - +a);
  return (
    <>
      <h2 className="text-2xl">{t("Week {week} check-in", { week })}</h2>
      <fieldset className="mt-4"><legend className="font-semibold">{t("How is your skin compared with Day 1?")}</legend>
        <div className="mt-3 grid gap-2">{faces.map((f, i) => <button key={f} aria-pressed={score === i + 1} onClick={() => { setScore(i + 1); setOk(false); }} className={`min-h-12 rounded-xl border-2 px-4 text-left font-semibold ${score === i + 1 ? "border-night bg-sun" : "border-line"}`}>{t(f)}</button>)}</div>
      </fieldset>
      {(score === 1 || score === 2) && <p className="mt-4 rounded-2xl border-2 border-bad p-4">{t("Stop the newest product and go back to cleanser, moisturiser and sunscreen. If it isn't settling in two days, see a doctor.")}</p>}
      <label className="mt-5 block font-semibold">{t("Anything you noticed? (optional)")}<textarea className="field py-3" rows={3} maxLength={500} value={note} onChange={(e) => { setNote(e.target.value); setOk(false); }} /></label>
      <button className="btn mt-4" disabled={!score} onClick={() => { update({ ...p, checks: { ...p.checks, [week]: { score, note: note.trim() } } }); setOk(true); }}>{ok ? t("Saved") : t("Save check-in")}</button>
      {plan.coaching && saved && <a className="btn-light mt-3 w-full" target="_blank" rel="noreferrer" href={whatsappLink(`myrichskin week ${week} check-in (day ${day}): ${faces[saved.score - 1]}. ${saved.note} [${langName(lang)}]`)}><MessageCircle className="size-5" aria-hidden />{t("Send to our team on WhatsApp")}</a>}
      {past.length > 0 && <><h3 className="mt-8 text-lg">{t("Your check-ins")}</h3><dl className="mt-1 divide-y divide-line">{past.map(([w, c]) => <div key={w} className="py-3"><dt className="font-bold">{t("Week {week}: {result}", { week: w, result: t(faces[c.score - 1]!) })}</dt>{c.note && <dd className="break-words text-muted">{c.note}</dd>}</div>)}</dl></>}
    </>
  );
}

function EntryForm({ token, c, day, full }: { token: string; c: MyChallenge; day: number; full: number }) {
  const t = useT(), [text, setText] = useState(c.entry ?? ""), [note, setNote] = useState(""), [busy, setBusy] = useState(false);
  if (day < 1) return null;
  const send = async () => {
    setBusy(true);
    try { setNote((await sendEntry({ data: { token, text } })).ok ? t("Entry sent. You can edit it until entries close.") : t("Entries are closed.")); } catch { setNote(t("Couldn't connect. Check your internet and try again.")); }
    setBusy(false);
  };
  return (
    <section className="mb-10 rounded-3xl bg-night p-5 text-white">
      <h2 className="text-xl">{t("Your challenge entry")}</h2>
      <p className="mt-1">{t("Full days logged: {n}. You need {min} to be judged.", { n: full, min: MIN_DAYS })}</p>
      {canEnter(day) ? <>
        <label className="mt-4 block font-semibold">{t("What did you change in your routine, and what did you learn?")}<textarea className="field py-3 text-night" rows={6} maxLength={1500} value={text} onChange={(e) => { setText(e.target.value); setNote(""); }} /></label>
        <button className="btn mt-3 !bg-sun !text-night" disabled={busy || text.trim().length < 30} onClick={send}>{t("Send entry")}</button>
      </> : <p className="mt-2">{day < 28 ? t("You can write your entry from day 28.") : t("Entries are closed.")}</p>}
      {note && <p role="status" className="mt-3 font-semibold">{note}</p>}
    </section>
  );
}

const Guide = ({ rows }: { rows: NonNullable<Plan["guide"]> }) => { const t = useT(); return (
  <>
    <h2 className="text-2xl">{t("Budget product guide")}</h2><p className="mt-1 text-muted">{t("Prices are rough online ranges and change often.")}</p>
    <div className="mt-3 divide-y divide-line">{rows.map((r) => <section key={r.name} className="py-5"><h3 className="text-lg">{r.name}</h3>{r.price && <p className="font-semibold">{r.price}</p>}<p className="mt-2"><strong>{t("Look for:")}</strong> {r.look}</p><p className="mt-1"><strong>{t("Skip:")}</strong> {r.skip}</p></section>)}</div>
  </>
); };
