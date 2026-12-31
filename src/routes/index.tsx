import { createFileRoute, Link } from "@tanstack/react-router";
import { Moon, Sun } from "lucide-react";
import { useEffect } from "react";
import { LangRow, useT } from "@/components/i18n";
import { Install } from "@/components/Install";
import { Weather } from "@/components/Weather";
import { getResult } from "@/lib/api";
import { savedToken } from "@/lib/browser";
import { isInstalled } from "@/lib/install";
import { Shell } from "@/components/Shell";
import { offers, rupees, site } from "@/config/site";

export const Route = createFileRoute("/")({ head: () => ({ links: [{ rel: "manifest", crossOrigin: "use-credentials" as const, href: "/api/manifest" }] }), component: Home });

const Cta = () => <Link to="/quiz" className="btn">{useT()("Start the free skin quiz")}</Link>;

function Home() {
  const t = useT(), price = rupees(offers.plan.paise);
  useEffect(() => { // the installed app opens on the plan once there is one
    const saved = savedToken();
    if (saved && isInstalled() && location.search.includes("app=1")) void getResult({ data: { token: saved } }).then((r) => { if (r?.paid) location.replace(`/p/${saved}`); }).catch(() => location.replace(`/p/${saved}`));
  }, []);
  return (
    <Shell track>
      <section className="bg-sun">
        <div className="wrap pb-10 pt-8">
          <LangRow />
          <h1 className="mt-7 text-[2.6rem] leading-[1.04]">{t("Five products on your shelf and still confused?")}</h1>
          <p className="mt-4 text-lg">{t("Get one simple routine for your skin, your weather and your budget. Answer 8 questions, then follow it for 30 days.")}</p>
          <div className="mt-6"><Cta /></div>
          <p className="mt-3 text-center text-base">{t("The quiz is free. The full plan is {price}, paid once.", { price })}</p>
          <div className="mt-5"><Install /></div>
        </div>
      </section>

      <div className="wrap pt-6"><Weather /></div>
      <section className="wrap pt-12" aria-labelledby="sample">
        <h2 id="sample" className="text-2xl">{t("What a day looks like")}</h2>
        <p className="mt-1 text-muted">{t("Sample for oily skin in a humid city.")}</p>
        <div className="mt-5 overflow-hidden rounded-3xl">
          <div className="bg-sun p-5"><p className="flex items-center gap-2 font-bold"><Sun className="size-5" aria-hidden />{t("Morning")}</p><p className="mt-1">{t("Gentle gel cleanser, light gel moisturiser, SPF 50 fluid sunscreen")}</p></div>
          <div className="bg-night p-5 text-white"><p className="flex items-center gap-2 font-bold"><Moon className="size-5" aria-hidden />{t("Night")}</p><p className="mt-1">{t("Gentle gel cleanser, light gel moisturiser. From week 2, one serum on three nights.")}</p></div>
        </div>
      </section>

      <section className="wrap pt-12">
        <h2 className="text-2xl">{t("What you get for {price}", { price })}</h2>
        <dl className="mt-4 divide-y divide-line">
          {[
            [t("Your morning and night routine"), t("The type of product, how much to use, and in what order.")],
            [t("What to buy first"), t("An order that respects your budget and what you already own.")],
            [t("What to stop or avoid"), t("Based on your skin, allergies and current products.")],
            [t("A daily checklist on your phone"), t("Add it to your home screen. It works offline, with no app store needed.")],
          ].map(([k, d]) => <div key={k} className="py-4"><dt className="font-bold">{k}</dt><dd className="text-muted">{d}</dd></div>)}
        </dl>
        {site.reviewedBy && <p className="mt-4 rounded-2xl bg-sun-soft p-4">{t("Plan rules reviewed by {name}.", { name: site.reviewedBy })}</p>}
      </section>

      <section className="wrap pt-12"><div className="rounded-3xl bg-night p-6 text-white">
        <h2 className="text-2xl">{t("Ask Mira, our AI helper")}</h2>
        <p className="mt-2">{t("Ask about your skin routine or your plan, any time, in your language. If you'd rather talk to a person, book a call.")}</p>
        <div className="mt-5 flex flex-wrap gap-3 text-night"><Link to="/chat" className="btn-light flex-1">{t("Chat with Mira")}</Link><Link to="/book" className="btn-light flex-1">{t("Book a call")}</Link></div>
      </div></section>

      <section className="wrap pt-12">
        <h2 className="text-2xl">{t("Common questions")}</h2>
        {[
          [t("Will this cure acne or remove marks?"), t("No plan can promise that. This gives you a sensible routine and a way to see what suits you. For painful or scarring acne, see a dermatologist.")],
          [t("Do I have to buy your products?"), t("We don't sell products. The plan tells you what type to look for, and you choose the brand.")],
          [t("Is it a subscription?"), t("No. You pay once and keep your plan.")],
          [t("What if I lose the link?"), t("Open “My plan” and use your mobile number with the payment ID from your Razorpay receipt.")],
        ].map(([q, a]) => <details key={q} className="border-b border-line py-4"><summary className="cursor-pointer font-bold">{q}</summary><p className="mt-2 text-muted">{a}</p></details>)}
        <div className="mt-8"><Cta /></div>
      </section>
    </Shell>
  );
}
