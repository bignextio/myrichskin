import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { offers, rupees, site } from "@/config/site";
import { adminReport } from "@/lib/api";
import { errorText } from "@/lib/browser";
import { dayLabel } from "@/lib/booking";
import { formatDateTime } from "@/lib/datetime";
import { langs } from "@/lib/lang";
import { verdict } from "@/lib/verdict";

export const Route = createFileRoute("/admin")({ head: () => ({ meta: [{ title: "Sales | myrichskin" }, { name: "robots", content: "noindex" }] }), component: Admin });
type Report = NonNullable<Awaited<ReturnType<typeof adminReport>>>;

type ChallengeInput = { fresh: boolean; open: boolean; slots: number; starts_at: string; prize_on: boolean; prize_name: string; prize_paise: number };

function ChallengeAdmin({ r, save }: { r: Report; save: (c: ChallengeInput) => Promise<void> }) {
  const c = r.challenge;
  const [f, setF] = useState({ open: c?.open ?? false, slots: String(c?.slots ?? 100), start: c ? new Date(Date.parse(c.starts_at) + 19_800_000).toISOString().slice(0, 16) : "", prize_on: c?.prize_on ?? false, prize_name: c?.prize_name || "iPhone 18 Pro (256 GB)", prize: String((c?.prize_paise || 16490000) / 100) });
  if (!r.challengeReady) return <p className="mt-8 rounded-2xl bg-sun-soft p-4">To use the challenge, run <code>db/002_challenge.sql</code> in Supabase.</p>;
  const ok = f.start && +f.slots > 0 && (!f.prize_on || (f.prize_name.trim().length > 1 && +f.prize > 0));
  const send = (fresh: boolean) => save({ fresh, open: f.open, slots: Math.round(+f.slots), starts_at: `${f.start}:00+05:30`, prize_on: f.prize_on, prize_name: f.prize_name, prize_paise: Math.round(+f.prize * 100) });
  const need = Math.ceil((+f.prize * 100) / offers.plan.paise), most = +f.slots * offers.plan.paise;
  const box = "size-6 shrink-0 accent-night";
  return (
    <section className="mt-8 rounded-3xl border-2 border-line p-5">
      <h2 className="text-xl">30-day challenge</h2>
      <p className="mt-1 text-muted">{c ? `${r.entrants.length} of ${c.slots} slots taken. People can join until the start time.` : "Not set up yet."}</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="font-semibold">Start date and time (India)<input type="datetime-local" className="field" value={f.start} onChange={(e) => setF({ ...f, start: e.target.value })} /></label>
        <label className="font-semibold">Slots<input inputMode="numeric" className="field" value={f.slots} onChange={(e) => setF({ ...f, slots: e.target.value.replace(/\D/g, "") })} /></label>
        <label className="font-semibold">Prize<input className="field" maxLength={80} value={f.prize_name} onChange={(e) => setF({ ...f, prize_name: e.target.value })} /></label>
        <label className="font-semibold">Prize value (₹)<input inputMode="numeric" className="field" value={f.prize} onChange={(e) => setF({ ...f, prize: e.target.value.replace(/\D/g, "") })} /></label>
      </div>
      <label className="mt-4 flex items-center gap-3 font-semibold"><input type="checkbox" className={box} checked={f.open} onChange={(e) => setF({ ...f, open: e.target.checked })} />Open for joining (shows on the home page)</label>
      <label className="mt-3 flex items-center gap-3 font-semibold"><input type="checkbox" className={box} checked={f.prize_on} onChange={(e) => setF({ ...f, prize_on: e.target.checked })} />Show the prize</label>
      <p className="mt-2 rounded-2xl bg-sun-soft p-4 text-base">Get a lawyer to approve the prize and rules before you show it. At {rupees(offers.plan.paise)} each, {f.slots || 0} slots bring in at most {rupees(most)}. The prize alone needs {need.toLocaleString("en-IN")} plan sales.</p>
      <div className="mt-4 flex flex-wrap gap-3"><button className="btn-light" disabled={!ok} onClick={() => void send(false)}>Save challenge</button>{c && Date.parse(c.starts_at) < Date.now() && <button className="px-3 underline" disabled={!ok} onClick={() => { if (confirm("Create a new challenge with these details? The old one keeps its entrants, but this page will show the new one.")) void send(true); }}>Create a new challenge</button>}</div>
      {r.entrants.length > 0 && <details className="mt-5"><summary className="font-bold">Entrants ({r.entrants.length})</summary><ul className="mt-2 divide-y divide-line">{r.entrants.map((e) => <li key={e.slot} className="py-3"><p><strong>Slot {e.slot}: {e.name}</strong>, {e.days} full days. <a className="underline" target="_blank" rel="noreferrer" href={`https://wa.me/91${e.phone}`}>WhatsApp</a></p><p className="whitespace-pre-wrap break-words text-base">{e.entry ?? "No entry yet"}</p></li>)}</ul></details>}
    </section>
  );
}

function Admin() {
  const [key, setKey] = useState(""), [days, setDays] = useState(7), [r, setR] = useState<Report | null>(null), [note, setNote] = useState(""), [spend, setSpend] = useState("");
  const load = async (e?: FormEvent, d = days, appointment?: { id: string; status: "confirmed" | "done" | "cancelled" }, challenge?: ChallengeInput) => {
    e?.preventDefault(); setNote("");
    try { const x = await adminReport({ data: { key, days: d, appointment, challenge } }); if (x) setR(x); else setNote("That key isn't right."); } catch (err) { setNote(errorText(err)); }
  };
  if (!r) return <form onSubmit={load} className="wrap grid min-h-dvh content-center gap-4"><h1 className="text-3xl">Sales</h1><label className="font-semibold">Admin key<input type="password" autoComplete="current-password" className="field" value={key} onChange={(e) => setKey(e.target.value)} /></label>{note && <p role="alert" className="text-bad">{note}</p>}<button className="btn">Open</button></form>;
  const pct = (n: number, of: number) => (of ? `${((n / of) * 100).toFixed(1)}%` : "–");
  const s = Number(spend) || 0, v = verdict(s, r.sales);
  return (
    <main className="mx-auto max-w-4xl px-5 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-3xl">Sales</h1>
        <label>Period <select className="ml-2 min-h-11 rounded-xl border-2 border-line px-3" value={days} onChange={(e) => { const d = +e.target.value; setDays(d); void load(undefined, d); }}>{[1, 7, 30, 90].map((d) => <option key={d} value={d}>Last {d === 1 ? "24 hours" : `${d} days`}</option>)}</select></label></div>
      {note && <p role="alert" className="mt-3 text-bad">{note}</p>}
      <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-4">{[
        ["Quizzes finished", r.quizzes, `${r.doctor} sent to a doctor`], ["Reached payment", r.checkouts, `${pct(r.checkouts, r.quizzes)} of quizzes`],
        ["Sales", r.sales, `${pct(r.sales, r.quizzes)} of quizzes`], ["Revenue", rupees(r.revenue), `${r.refunds} refunded`],
        ["Average order", r.sales ? rupees(r.revenue / r.sales) : "–", "Target: ₹579"], [offers.guide.name, pct(r.guide, r.sales), "Assumed: 30%"], ["90-day add-on", pct(r.coaching, r.sales), "Assumed: 15%"],
      ].map(([k, val, h]) => <div key={k}><dt className="text-base text-muted">{k}</dt><dd className="font-display text-3xl font-bold">{val}</dd><dd className="text-sm text-muted">{h}</dd></div>)}</dl>
      <section className="mt-8 rounded-3xl bg-sun-soft p-5"><label className="font-bold">Meta ad spend in this period (₹)<input inputMode="numeric" className="field max-w-56" value={spend} onChange={(e) => setSpend(e.target.value.replace(/[^\d.]/g, ""))} /></label>
        {s > 0 && <p className="mt-3 text-lg"><strong>{r.sales ? `${rupees((s / r.sales) * 100)} per sale. ` : "No sales yet. "}</strong>{v} Revenue minus ads: {rupees(r.revenue - s * 100)}, before fees and GST.</p>}</section>
      <ChallengeAdmin key={JSON.stringify(r.challenge)} r={r} save={(c) => load(undefined, days, undefined, c)} />
      <h2 className="mt-8 text-xl">Upcoming calls</h2>
      {r.appointments.length === 0 ? <p className="mt-2 text-muted">Call requests will show up here.</p> :
        <ul className="mt-2 divide-y divide-line">{r.appointments.map((a) => <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div><p className="font-bold">{dayLabel(a.day, "en")}, {a.slot}: {a.name} ({langs.find(([l]) => l === a.lang)?.[1]})</p>{a.topic && <p className="break-words text-base text-muted">{a.topic}</p>}<a className="underline" target="_blank" rel="noreferrer" href={`https://wa.me/91${a.phone}?text=${encodeURIComponent(`Hi ${a.name}, this is the ${site.name} team. Your call is confirmed for ${dayLabel(a.day, "en")} at ${a.slot}.`)}`}>WhatsApp {a.phone}</a></div>
          <div className="flex items-center gap-2"><span className="font-semibold">{a.status}</span>{a.status === "requested" && <button className="btn-light" onClick={() => void load(undefined, days, { id: a.id, status: "confirmed" })}>Confirm</button>}{a.status === "confirmed" && <button className="btn-light" onClick={() => void load(undefined, days, { id: a.id, status: "done" })}>Done</button>}{a.status !== "done" && <button className="px-3 py-3 underline" onClick={() => void load(undefined, days, { id: a.id, status: "cancelled" })}>Cancel</button>}</div></li>)}</ul>}
      <h2 className="mt-8 text-xl">Latest customers</h2>
      {r.customers.length === 0 ? <p className="mt-2 text-muted">Sales will show up here.</p> :
        <div className="mt-2 overflow-x-auto"><table className="w-full text-left text-base"><thead><tr>{["Paid", "Name", "Bought", "Amount", "Ad", "Language", "Started"].map((h) => <th key={h} className="whitespace-nowrap py-2 pr-5">{h}</th>)}</tr></thead>
          <tbody>{r.customers.map((c) => <tr key={c.orderId} className="border-t border-line align-top"><td className="whitespace-nowrap py-3 pr-5">{formatDateTime(c.at)}</td><td className="pr-5 pt-3"><a className="underline" target="_blank" rel="noreferrer" href={`https://wa.me/91${c.phone}`}>{c.name}</a></td><td className="pr-5 pt-3">{c.items.map((i) => ({ plan: "30-day plan", guide: "Guide", coaching: "90-day" })[i]).join(", ")}</td><td className="pr-5 pt-3">{rupees(c.amount)}</td><td className="pr-5 pt-3">{c.ad || "–"}</td><td className="pr-5 pt-3">{langs.find(([l]) => l === c.lang)?.[1]}</td><td className="pt-3">{c.start ?? "Not yet"}</td></tr>)}</tbody></table></div>}
    </main>
  );
}
