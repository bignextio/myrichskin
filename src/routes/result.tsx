import { createFileRoute } from "@tanstack/react-router";
import { Loader2, Lock } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { useLang, useT } from "@/components/i18n";
import { Shell } from "@/components/Shell";
import { basket, offers, rupees, site, totalPaise, type AddOn } from "@/config/site";
import { whenLabel, type PublicChallenge } from "@/lib/challenge";
import { confirmPayment, createOrder, getChallenge, getResult } from "@/lib/api";
import { errorText, loadRazorpay, savedToken, track } from "@/lib/browser";
import type { Teaser } from "@/lib/plan-types";
import { Message } from "@/router";

export const Route = createFileRoute("/result")({ head: () => ({ meta: [{ title: "Your skin profile | myrichskin" }, { name: "robots", content: "noindex" }], links: [{ rel: "manifest", crossOrigin: "use-credentials" as const, href: "/api/manifest" }] }), component: Result });

// A full page load, so the Meta pixel on this page never sees the private plan link.
const openPlan = (token: string) => location.replace(`/p/${token}`);

function Result() {
  const t = useT();
  const [token, setToken] = useState<string | null>(null);
  const [teaser, setTeaser] = useState<Teaser | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "none" | "error">("loading");
  useEffect(() => {
    const saved = savedToken();
    if (!saved) { setState("none"); return; }
    getResult({ data: { token: saved } }).then((r) => {
      if (!r) return setState("none");
      if (r.paid) return openPlan(saved);
      setToken(saved); setTeaser(r.teaser); setState("ready");
    }).catch(() => setState("error"));
  }, []);

  if (state === "none") return <Message title="Take the quiz first" text="We don't have your answers on this phone." />;
  if (state === "error") return <Message title="Couldn't load your result" text="Check your internet and try again." reload />;
  if (!teaser || !token) return <div className="grid min-h-dvh place-content-center"><Loader2 className="size-9 animate-spin" aria-label={t("Loading")} /></div>;
  if (teaser.doctor) return <SeeDoctor />;
  return (
    <Shell track>
      <section className="bg-sun"><div className="wrap py-8">
        <p className="font-semibold">{t("Your skin profile")}</p>
        <h1 className="mt-1 text-[2.1rem]">{teaser.label}</h1>
      </div></section>
      <section className="wrap pt-7">
        <ul className="divide-y divide-line">{teaser.insights.map((i) => <li key={i} className="py-4 first:pt-0">{i}</li>)}</ul>
        <h2 className="mt-6 text-2xl">{t("Your plan is ready to unlock")}</h2>
        <ul className="mt-3 grid gap-2">{[t("Morning and night routine, step by step"), t("What to buy first on your budget"), t("Which nights to use a serum, if you need one"), t("What to avoid with your skin"), t("30-day checklist and weekly check-ins")].map((x) => <li key={x} className="flex gap-3"><Lock className="mt-1 size-5 shrink-0 text-muted" aria-hidden />{x}</li>)}</ul>
      </section>
      <Checkout token={token} />
    </Shell>
  );
}

export const addOnText: Record<AddOn, string> = {
  guide: "Fair prices, what to look for on the label, and what to skip.",
  coaching: "Two more months of plan, and a reply from our team to your weekly WhatsApp check-in.",
};

function Checkout({ token }: { token: string }) {
  const { lang, t } = useLang();
  const [challenge, setChallenge] = useState<PublicChallenge | null>(null);
  useEffect(() => { void getChallenge().then(setChallenge).catch(() => {}); }, []);
  const [addOns, setAddOns] = useState<AddOn[]>([]);
  const [form, setForm] = useState({ name: "", phone: "", email: "" });
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [demoOrder, setDemoOrder] = useState<{ orderId: string; amount: number } | null>(null);
  const total = totalPaise(basket(addOns));

  const done = async (orderId: string, paymentId: string, signature: string, amount: number) => {
    setBusy(true); setNote(t("Confirming your payment…"));
    let ok = false;
    try { ok = (await confirmPayment({ data: { token, orderId, paymentId, signature } })).ok; } catch { /* the webhook may still confirm it */ }
    for (let i = 0; !ok && i < 6; i++) { await new Promise((r) => setTimeout(r, 2500)); ok = !!(await getResult({ data: { token } }).catch(() => null))?.paid; }
    if (!ok) { setBusy(false); setNote(t("Your bank is taking longer than usual. Please don't pay again. Open this page in a few minutes, or message us on WhatsApp.")); return; }
    track("Purchase", { value: amount / 100, currency: "INR" }, orderId);
    setTimeout(() => openPlan(token), 400); // lets the pixel request leave first
  };
  const pay = async (e: FormEvent) => {
    e.preventDefault();
    const phone = form.phone.replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, "");
    if (form.name.trim().length < 2) return setNote(t("Enter your name."));
    if (!/^[6-9]\d{9}$/.test(phone)) return setNote(t("Enter a 10-digit mobile number."));
    setBusy(true); setNote("");
    try {
      const o = await createOrder({ data: { token, name: form.name, phone, email: form.email, addOns } });
      if (o.status === "paid") return openPlan(token);
      track("InitiateCheckout", { value: o.amount / 100, currency: "INR" });
      if (o.demo) { setDemoOrder(o); setBusy(false); return; }
      await loadRazorpay();
      let paid = false;
      new window.Razorpay!({
        key: o.keyId, order_id: o.orderId, amount: o.amount, currency: "INR", name: site.name, description: offers.plan.name,
        prefill: { name: form.name, contact: `+91${phone}`, email: form.email }, theme: { color: "#1d1a33" },
        handler: (r: { razorpay_payment_id: string; razorpay_signature: string }) => { paid = true; void done(o.orderId, r.razorpay_payment_id, r.razorpay_signature, o.amount); },
        modal: { ondismiss: () => { if (!paid) { setBusy(false); setNote(t("Payment window closed. If money left your account, don't pay again: your plan will unlock here shortly.")); } } },
      }).open();
    } catch (err) { setNote(t(errorText(err))); setBusy(false); }
  };

  return (
    <form onSubmit={pay} onChange={() => setNote("")} noValidate className="wrap mt-8" aria-label={t("Checkout")}>
      <div className="rounded-3xl border-2 border-night p-5">
        <div className="flex items-baseline justify-between"><h2 className="text-xl">{t(offers.plan.name)}</h2><p className="text-xl font-bold">{rupees(offers.plan.paise)}</p></div>
        <fieldset disabled={busy || !!demoOrder} className="mt-5 grid gap-3">
          <legend className="mb-3 font-bold">{t("Add if you want")}</legend>
          {(["guide", "coaching"] as const).map((id) => {
            const on = addOns.includes(id);
            return (
              <label key={id} className={`flex cursor-pointer gap-3 rounded-2xl p-4 ${on ? "bg-sun" : "bg-night-soft"}`}>
                <input type="checkbox" className="mt-1 size-5 shrink-0 accent-night" checked={on} onChange={() => setAddOns(on ? addOns.filter((x) => x !== id) : [...addOns, id])} />
                <span className="flex-1"><span className="flex justify-between gap-3 font-bold"><span>{t(offers[id].name)}</span><span className="whitespace-nowrap">+{rupees(offers[id].paise)}</span></span><span className="mt-0.5 block text-base">{t(addOnText[id])}</span></span>
              </label>
            );
          })}
        </fieldset>
        <fieldset disabled={busy || !!demoOrder} className="mt-6 grid gap-4">
          <label className="font-semibold">{t("Name")}<input className="field" autoComplete="name" maxLength={80} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
          <label className="font-semibold">{t("Mobile number")}<input className="field" type="tel" inputMode="tel" autoComplete="tel" maxLength={16} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></label>
          <label className="font-semibold">{t("Email (optional)")}<input className="field" type="email" autoComplete="email" maxLength={200} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
        </fieldset>
        <div className="mt-6 flex items-baseline justify-between border-t border-line pt-4 text-lg font-bold"><span>{t("Total")}</span><span data-testid="total">{rupees(total)}</span></div>
        {challenge && challenge.taken < challenge.slots && <p className="mt-4 rounded-2xl bg-night p-4 text-base text-white">{challenge.prize && <strong className="mb-1 block text-sun">{t("One winner gets an {prize}", { prize: challenge.prize.name })}</strong>}{t("Includes a challenge slot, confirmed when your payment succeeds. {left} left. Day 1 is {date}.", { left: challenge.slots - challenge.taken, date: whenLabel(challenge.startsAt, lang) })} <a className="underline" href="/challenge-rules" target="_blank">{t("Challenge rules")}</a></p>}
        {note && <p role="status" className="mt-3 rounded-xl bg-sun-soft p-3">{note}</p>}
        {demoOrder
          ? <div className="mt-4 rounded-2xl bg-sun-soft p-4"><p className="font-bold">Demo mode: no money moves.</p><button type="button" className="btn mt-3" onClick={() => done(demoOrder.orderId, `pay_demo_${demoOrder.orderId.slice(-8)}`, "demo", demoOrder.amount)}>Pretend to pay {rupees(demoOrder.amount)}</button></div>
          : <button className="btn mt-4" disabled={busy}>{busy && <Loader2 className="animate-spin" aria-hidden />}{t("Pay {price}", { price: rupees(total) })}</button>}
        <p className="mt-3 text-center text-sm text-muted">{t("UPI, cards and netbanking through Razorpay. One payment, including taxes. By paying you accept our terms and refund policy.")} <a className="underline" href="/terms">{t("Terms")}</a> · <a className="underline" href="/refunds">{t("Refunds")}</a></p>
      </div>
    </form>
  );
}

function SeeDoctor() {
  const t = useT();
  return (
    <Shell>
      <section className="wrap pt-6">
        <h1 className="text-[2rem]">{t("Please see a doctor before starting a new routine")}</h1>
        <p className="mt-4">{t("You told us you're pregnant, trying or breastfeeding, using a prescription treatment, or have painful, broken or reacting skin. A quiz can't safely plan for that, so we won't sell you one.")}</p>
        <h2 className="mt-8 text-xl">{t("Until your appointment")}</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5"><li>{t("Don't start any new acid, retinol or serum.")}</li><li>{t("Keep using any treatment your doctor gave you, as they told you to.")}</li><li>{t("Take photos and a list of what you use now to the visit.")}</li></ul>
        <p className="mt-6 rounded-2xl bg-sun-soft p-4"><strong>{t("Swollen lips or face, or trouble breathing?")}</strong> {t("Get emergency help now. Call 112.")}</p>
        <a className="btn-light mt-6" href="/quiz">{t("I chose that by mistake")}</a>
      </section>
    </Shell>
  );
}
