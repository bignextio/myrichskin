import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Check, Loader2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { LangSelect, useT } from "@/components/i18n";
import { submitQuiz } from "@/lib/api";
import { adSource, errorText, rememberSource, saveToken, startPixel, track } from "@/lib/browser";
import { profileSchema, questions } from "@/lib/quiz";

export const Route = createFileRoute("/quiz")({ head: () => ({ meta: [{ title: "Free skin quiz | myrichskin" }], links: [{ rel: "manifest", crossOrigin: "use-credentials" as const, href: "/api/manifest" }] }), component: Quiz });

function Quiz() {
  const [step, setStep] = useState(0);
  const [a, setA] = useState<Record<string, string[]>>({});
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const navigate = useNavigate(), t = useT();
  useEffect(() => { rememberSource(); startPixel(); setReady(true); }, []);
  useEffect(() => { if (step) heading.current?.focus(); }, [step]);

  const q = questions[step];
  const picked = q ? (a[q.id] ?? []) : [];
  const choose = (v: string) => {
    if (!q) return;
    if (!q.multi) { setA({ ...a, [q.id]: [v] }); setTimeout(() => setStep(step + 1), 160); return; }
    const next = v === "none" ? ["none"] : picked.includes(v) ? picked.filter((x) => x !== v) : [...picked.filter((x) => x !== "none"), v];
    setA({ ...a, [q.id]: next });
  };
  const finish = async () => {
    const profile = profileSchema.safeParse(Object.fromEntries(questions.map((x) => [x.id, x.multi ? a[x.id] : a[x.id]?.[0]])));
    if (!profile.success) { setError(t("One answer is missing. Go back and check.")); return; }
    setBusy(true); setError("");
    try {
      const { token } = await submitQuiz({ data: { profile: profile.data, adultAndConsent: true, source: adSource() } });
      saveToken(token); track("Lead");
      await navigate({ to: "/result" });
    } catch (e) { setError(t(errorText(e))); setBusy(false); }
  };

  return (
    <main className="wrap flex min-h-dvh flex-col pb-8" data-ready={ready}>
      <div className="flex h-16 items-center gap-4">
        {step === 0 ? <a href="/" aria-label={t("Back to home")} className="-ml-3 p-3"><ArrowLeft /></a> : <button aria-label={t("Previous question")} className="-ml-3 p-3" onClick={() => setStep(step - 1)}><ArrowLeft /></button>}
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-night-soft" role="progressbar" aria-label={t("Quiz progress")} aria-valuemin={0} aria-valuemax={questions.length} aria-valuenow={step}><div className="h-full rounded-full bg-sun transition-[width]" style={{ width: `${(step / questions.length) * 100}%` }} /></div>
        <span className="text-sm tabular-nums text-muted">{Math.min(step + 1, questions.length)}/{questions.length}</span>
      </div>
      {q ? (
        <>
          <h1 ref={heading} tabIndex={-1} className="mt-6 text-[1.9rem] outline-none">{t(q.title)}</h1>
          {q.multi && <p className="mt-2 text-muted">{t("Choose all that apply.")}</p>}
          <div className="mt-6 grid gap-3">
            {q.options.map((x) => {
              const on = picked.includes(x.value);
              return (
                <button key={x.value} aria-pressed={on} disabled={!ready} onClick={() => choose(x.value)} className={`flex min-h-15 items-center justify-between gap-3 rounded-2xl border-2 px-5 py-3 text-left font-semibold ${on ? "border-night bg-sun" : "border-line bg-white"}`}>
                  <span>{t(x.label)}{x.hint && <span className={`block text-base font-normal ${on ? "" : "text-muted"}`}>{t(x.hint)}</span>}</span>{on && <Check className="shrink-0" aria-hidden />}
                </button>
              );
            })}
          </div>
          {q.multi && <button className="btn mt-6" disabled={!picked.length} onClick={() => setStep(step + 1)}>{t("Continue")}</button>}
          {step === 0 && <div className="mt-8"><LangSelect /></div>}
        </>
      ) : (
        <>
          <h1 ref={heading} tabIndex={-1} className="mt-6 text-[1.9rem] outline-none">{t("Your answers are in")}</h1>
          <p className="mt-3">{t("We use them only to build your plan. We don't share them with advertisers.")}</p>
          <label className="mt-6 flex gap-4 rounded-2xl border-2 border-line p-5"><input type="checkbox" className="mt-1 size-6 shrink-0 accent-night" checked={agree} onChange={(e) => setAgree(e.target.checked)} /><span>{t("I'm 18 or older, and I agree to myrichskin storing my skin, allergy and health answers to make my plan.")} <a className="underline" href="/privacy" target="_blank">{t("Privacy notice")}</a></span></label>
          {error && <p role="alert" className="mt-4 font-semibold text-bad">{error}</p>}
          <button className="btn mt-6" disabled={!agree || busy} onClick={finish}>{busy && <Loader2 className="animate-spin" aria-hidden />}{t("See my skin profile")}</button>
        </>
      )}
    </main>
  );
}
