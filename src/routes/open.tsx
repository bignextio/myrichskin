import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { useT } from "@/components/i18n";
import { Shell } from "@/components/Shell";
import { whatsappLink } from "@/config/site";
import { getResult, restorePlan } from "@/lib/api";
import { errorText, savedToken, saveToken } from "@/lib/browser";

/** “My plan”: opens the plan saved on this phone, or finds it from the payment receipt. */
export const Route = createFileRoute("/open")({ head: () => ({ meta: [{ title: "My plan | myrichskin" }] }), component: Open });

function Open() {
  const t = useT();
  const [show, setShow] = useState(false), [phone, setPhone] = useState(""), [id, setId] = useState(""), [note, setNote] = useState(""), [busy, setBusy] = useState(false);
  useEffect(() => {
    const saved = savedToken();
    if (!saved) { setShow(true); return; }
    getResult({ data: { token: saved } }).then((r) => { if (r?.paid) location.replace(`/p/${saved}`); else setShow(true); }).catch(() => location.replace(`/p/${saved}`)); // offline: try the saved copy
  }, []);
  const find = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setNote("");
    try {
      const r = await restorePlan({ data: { phone: phone.replace(/\D/g, "").slice(-10), paymentId: id } });
      if (r) { saveToken(r.token); location.replace(`/p/${r.token}`); return; }
      setNote(t("No plan matches those details. Check both, or message us on WhatsApp."));
    } catch (err) { setNote(t(errorText(err).includes("Invalid") ? "Enter your 10-digit mobile number and the full payment ID." : errorText(err))); }
    setBusy(false);
  };
  if (!show) return <p className="grid min-h-dvh place-content-center">{t("Opening your plan…")}</p>;
  return (
    <Shell>
      <form onSubmit={find} className="wrap grid gap-5 pt-6">
        <h1 className="text-3xl">{t("Find your plan")}</h1>
        <p>{t("Use the mobile number you paid with and the payment ID on your Razorpay receipt.")}</p>
        <label className="font-semibold">{t("Mobile number")}<input className="field" type="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} /></label>
        <label className="font-semibold">{t("Payment ID")}<input className="field" placeholder="pay_…" autoCapitalize="none" value={id} onChange={(e) => setId(e.target.value)} /></label>
        {note && <p role="alert" className="font-semibold text-bad">{note}</p>}
        <button className="btn" disabled={busy}>{t("Open my plan")}</button>
        <p>{t("Can't find the receipt?")} <a className="underline" href={whatsappLink("Hi, I can't find my myrichskin plan.")}>{t("Message us on WhatsApp")}</a><br />{t("New here?")} <a className="underline" href="/quiz">{t("Take the free quiz")}</a></p>
      </form>
    </Shell>
  );
}
