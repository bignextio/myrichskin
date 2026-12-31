import { useRouterState } from "@tanstack/react-router";
import { useMemo } from "react";
import { langs, LANG_COOKIE, translator, type Dict, type Lang } from "@/lib/lang";

export function useLang() {
  const data = useRouterState({ select: (s) => s.matches[0]?.loaderData }) as { lang: Lang; dict: Dict } | undefined;
  const t = useMemo(() => translator(data?.dict ?? {}), [data?.dict]);
  return { lang: data?.lang ?? ("en" as Lang), t };
}
export const useT = () => useLang().t;

function change(lang: string) {
  document.cookie = `${LANG_COOKIE}=${lang}; path=/; max-age=31536000; samesite=lax`;
  const u = new URL(location.href); u.searchParams.delete("lang"); location.replace(u);
}
export function LangSelect() {
  const { lang } = useLang();
  return <select aria-label="Language" value={lang} onChange={(e) => change(e.target.value)} className="min-h-11 rounded-xl border-2 border-night/25 bg-white px-2 text-base font-semibold">{langs.map(([c, n]) => <option key={c} value={c} lang={c}>{n}</option>)}</select>;
}
export function LangRow() {
  const { lang } = useLang();
  return <div role="group" aria-label="Language" className="flex flex-wrap gap-2">{langs.map(([c, n]) => <button key={c} lang={c} aria-pressed={c === lang} onClick={() => change(c)} className={`min-h-11 rounded-full px-4 text-base font-semibold ${c === lang ? "bg-night text-white" : "bg-white"}`}>{n}</button>)}</div>;
}
