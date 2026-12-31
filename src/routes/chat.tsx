import { createFileRoute, Link } from "@tanstack/react-router";
import { SendHorizontal } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { LangSelect, useT } from "@/components/i18n";
import { AppNav } from "@/components/Shell";
import { chat } from "@/lib/api";
import { errorText, savedToken } from "@/lib/browser";

export const Route = createFileRoute("/chat")({ head: () => ({ meta: [{ title: "Mira, AI helper | myrichskin" }], links: [{ rel: "manifest", crossOrigin: "use-credentials" as const, href: "/api/manifest" }] }), component: Chat });

type Msg = { from: "me" | "mira"; text: string; action?: "none" | "book" | "quiz" };
const KEY = "mrs-chat";

function Chat() {
  const t = useT();
  const [msgs, setMsgs] = useState<Msg[]>([]), [text, setText] = useState(""), [busy, setBusy] = useState(false), [ready, setReady] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { try { setMsgs(JSON.parse(sessionStorage.getItem(KEY) ?? "[]") as Msg[]); } catch { /* start fresh */ } setReady(true); }, []);
  useEffect(() => { if (msgs.length) { try { sessionStorage.setItem(KEY, JSON.stringify(msgs.slice(-40))); } catch { /* ignore */ } } end.current?.scrollIntoView({ block: "end" }); }, [msgs, busy]);

  // Common questions have fixed, checked answers, so they are instant and work without the AI.
  const faq: [string, string][] = [
    [t("Will this cure acne or remove marks?"), t("No plan can promise that. This gives you a sensible routine and a way to see what suits you. For painful or scarring acne, see a dermatologist.")],
    [t("Do I have to buy your products?"), t("We don't sell products. The plan tells you what type to look for, and you choose the brand.")],
    [t("Is it a subscription?"), t("No. You pay once and keep your plan.")],
  ];
  const ask = async (q: string) => {
    if (!q || busy) return;
    const next: Msg[] = [...msgs, { from: "me", text: q }]; setMsgs(next); setText(""); setBusy(true);
    const known = faq.find(([x]) => x === q)?.[1];
    try {
      const r = known ? { reply: known, action: "none" as const, canned: false } : await chat({ data: { token: savedToken(), turns: next.slice(-11).map(({ from, text }) => ({ from, text })) } });
      setMsgs([...next, { from: "mira", text: r.canned ? t(r.reply) : r.reply, action: r.action }]);
    } catch (e) { setMsgs([...next, { from: "mira", text: t(errorText(e)), action: "book" }]); }
    setBusy(false);
  };
  const bubble = (from: Msg["from"]) => `max-w-[85%] whitespace-pre-wrap break-words rounded-3xl px-4 py-3 ${from === "me" ? "ml-auto rounded-br-lg bg-night text-white" : "mr-auto rounded-bl-lg bg-night-soft"}`;
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-10 bg-sun"><div className="wrap flex h-18 items-center gap-3">
        <span aria-hidden className="grid size-11 shrink-0 place-content-center rounded-full bg-night font-display text-xl font-bold text-sun">M</span>
        <div className="min-w-0 flex-1"><h1 className="!text-xl">{t("Mira")}</h1><p className="text-sm leading-tight">{t("AI helper, not a doctor")}</p></div><LangSelect />
      </div></header>
      <main className="wrap flex-1 pb-60 pt-5">
        <div role="log" aria-live="polite" className="grid gap-3">
          <p className={bubble("mira")}>{t("Hi, I'm Mira, the myrichskin AI helper. What's going on with your skin?")}</p>
          {msgs.map((m, i) => <div key={i} className="grid gap-2"><p className={bubble(m.from)}>{m.text}</p>
            {m.action === "book" && <Link to="/book" className="btn-light mr-auto">{t("Book a call")}</Link>}{m.action === "quiz" && <Link to="/quiz" className="btn-light mr-auto">{t("Take the free quiz")}</Link>}</div>)}
          {busy && <p className={bubble("mira")}><span className="sr-only">{t("Mira is typing")}</span><span aria-hidden className="dots"><i /><i /><i /></span></p>}
        </div>
        {!msgs.length && <div className="mt-6 grid gap-2">{faq.map(([q]) => <button key={q} disabled={!ready} onClick={() => void ask(q)} className="min-h-12 rounded-2xl border-2 border-line px-4 py-2 text-left font-semibold">{q}</button>)}<Link to="/book" className="grid min-h-12 items-center rounded-2xl border-2 border-line px-4 py-2 font-semibold">{t("Book a call")}</Link></div>}
        <div ref={end} className="scroll-mb-60" />
      </main>
      <form onSubmit={(e: FormEvent) => { e.preventDefault(); void ask(text.trim()); }} className="fixed inset-x-0 bottom-[calc(65px+env(safe-area-inset-bottom))] z-10 mx-auto max-w-[480px] border-t border-line bg-white px-4 pb-3 pt-3">
        <div className="flex items-end gap-2">
          <textarea aria-label={t("Write to Mira")} placeholder={t("Write to Mira")} rows={1} maxLength={600} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void ask(text.trim()); } }} className="field-sizing-content max-h-32 min-h-12 min-w-0 flex-1 resize-none rounded-3xl border-2 border-line px-4 py-2.5" />
          <button aria-label={t("Send")} disabled={!ready || busy || !text.trim()} className="grid size-12 shrink-0 place-content-center rounded-full bg-night text-white"><SendHorizontal className="size-5" aria-hidden /></button>
        </div>
        <p className="mt-2 text-center text-xs leading-snug text-muted">{t("Replies are written by AI and can be wrong. Don't share payment details.")}</p>
      </form>
      <AppNav />
    </div>
  );
}
