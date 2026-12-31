import { Link, useRouterState } from "@tanstack/react-router";
import { House, ListChecks, MessageCircleHeart, NotebookPen } from "lucide-react";
import { useEffect, type ReactNode } from "react";
import { LangSelect, useT } from "./i18n";
import { TabBar, tabClass, TabIcon } from "./TabBar";
import { site } from "@/config/site";
import { rememberSource, startPixel } from "@/lib/browser";

export const Logo = () => (
  <a href="/" className="inline-flex items-center gap-2 font-display text-xl font-bold"><img src="/icon-192.png" alt="" width="34" height="34" className="rounded-[10px]" />{site.name}</a>
);

export function AppNav() {
  const t = useT(), path = useRouterState({ select: (s) => s.location.pathname });
  return <TabBar label={t("Main menu")}>{([["/", House, t("Home")], ["/quiz", ListChecks, t("Skin quiz")], ["/chat", MessageCircleHeart, t("Mira")], ["/open", NotebookPen, t("My plan")]] as const).map(([to, Icon, label]) =>
    <Link key={to} to={to} aria-current={path === to ? "page" : undefined} className={tabClass(path === to)}><TabIcon on={path === to}><Icon className="size-5" aria-hidden /></TabIcon>{label}</Link>)}</TabBar>;
}

/** Page frame for public pages. `track` starts the Meta pixel; legal and private pages leave it off. */
export function Shell({ children, track = false }: { children: ReactNode; track?: boolean }) {
  const t = useT();
  useEffect(() => { rememberSource(); if (track) startPixel(); }, [track]);
  return (
    <>
      <header className="wrap flex h-16 items-center justify-between"><Logo /><LangSelect /></header>
      <main>{children}</main>
      <footer className="wrap mt-14 border-t border-line pb-28 pt-8 text-sm text-muted">
        <p>{t("General skincare guidance for adults. It isn't a diagnosis or medical treatment, and results vary.")}</p>
        <p className="mt-3">{t("Sold by")} {site.seller}, {site.address}. <a className="underline" href={`mailto:${site.email}`}>{site.email}</a></p>
        <nav className="mt-3 flex flex-wrap gap-x-5 gap-y-1">
          {[["/terms", t("Terms")], ["/privacy", t("Privacy")], ["/refunds", t("Refunds")], [`https://wa.me/${site.whatsapp}`, t("WhatsApp us")]].map(([h, label]) => <a key={h} className="py-2 underline" href={h}>{label}</a>)}
        </nav>
      </footer>
      <AppNav />
    </>
  );
}
