import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { useLang } from "@/components/i18n";
import { Shell } from "@/components/Shell";
import { bookCall, freeSlots } from "@/lib/api";
import { dayLabel } from "@/lib/booking";
import { errorText } from "@/lib/browser";

export const Route = createFileRoute("/book")({ head: () => ({ meta: [{ title: "Book a call | myrichskin" }] }), component: Book });

function Book() {
  const { lang, t } = useLang();
  const [days, setDays] = useState<{ day: string; times: string[] }[]>([]), [day, setDay] = useState(""), [slot, setSlot] = useState("");
  const [form, setForm] = useState({ name: "", phone: "", topic: "" }), [note, setNote] = useState(""), [busy, setBusy] = useState(false), [sent, setSent] = useState(false);
  const load = () => freeSlots().then((d) => { const open = d.filter((x) => x.times.length); setDays(open); setDay((v) => (open.some((x) => x.day === v) ? v : (open[0]?.day ?? ""))); }).catch((e) => setNote(t(errorText(e))));
  useEffect(() => { void load(); }, []);
  const send = async (e: FormEvent) => {
    e.preventDefault();
    const phone = form.phone.replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, "");
    if (!day || !slot) return setNote(t("Choose a day and time."));
    if (form.name.trim().length < 2) return setNote(t("Enter your name."));
    if (!/^[6-9]\d{9}$/.test(phone)) return setNote(t("Enter a 10-digit mobile number."));
    setBusy(true); setNote("");
    try { if ((await bookCall({ data: { ...form, phone, day, slot } })).ok) setSent(true); else { setNote(t("That time was just taken. Pick another.")); setSlot(""); await load(); } } catch (err) { setNote(t(errorText(err))); }
    setBusy(false);
  };
  if (sent) return <Shell><section className="wrap pt-8"><h1 className="text-3xl">{t("Request sent")}</h1><p className="mt-3">{t("You asked for {day}, {time}. We'll confirm on WhatsApp before the call.", { day: dayLabel(day, lang), time: slot })}</p><Link to="/chat" className="btn mt-6">{t("Chat with Mira")}</Link></section></Shell>;
  const pill = (on: boolean) => `min-h-12 rounded-xl border-2 px-4 text-base font-semibold ${on ? "border-night bg-sun" : "border-line bg-white"}`;
  return (
    <Shell>
      <form onSubmit={send} onChange={() => setNote("")} noValidate className="wrap pt-6">
        <h1 className="text-3xl">{t("Book a call")}</h1>
        <p className="mt-2">{t("Pick a time for a phone call. Our team will confirm it on WhatsApp. This isn't a doctor's appointment.")}</p>
        <fieldset className="mt-6"><legend className="mb-2 font-bold">{t("Day")}</legend><div className="grid grid-cols-3 gap-2">{days.map((d) => <button type="button" key={d.day} aria-pressed={d.day === day} onClick={() => { setDay(d.day); setSlot(""); }} className={`${pill(d.day === day)} !px-1`}>{dayLabel(d.day, lang)}</button>)}</div></fieldset>
        <fieldset className="mt-5"><legend className="mb-2 font-bold">{t("Time")}</legend><div className="grid grid-cols-2 gap-2">{days.find((d) => d.day === day)?.times.map((x) => <button type="button" key={x} aria-pressed={x === slot} onClick={() => setSlot(x)} className={pill(x === slot)}>{x}</button>)}</div></fieldset>
        <div className="mt-6 grid gap-4">
          <label className="font-semibold">{t("Name")}<input className="field" autoComplete="name" maxLength={80} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
          <label className="font-semibold">{t("Mobile number")}<input className="field" type="tel" autoComplete="tel" maxLength={16} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></label>
          <label className="font-semibold">{t("What would you like to talk about? (optional)")}<textarea className="field py-3" rows={3} maxLength={500} value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })} /></label>
        </div>
        {note && <p role="alert" className="mt-4 font-semibold text-bad">{note}</p>}
        <button className="btn mt-5" disabled={busy}>{t("Request this time")}</button>
      </form>
    </Shell>
  );
}
