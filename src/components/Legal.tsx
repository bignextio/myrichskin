import type { ReactNode } from "react";
import { useLang } from "./i18n";
import { Shell } from "./Shell";
export function Legal({ title, children }: { title: string; children: ReactNode }) {
  const { lang, t } = useLang();
  return <Shell><article className="wrap space-y-4 pt-6 [&_h2]:pt-4 [&_h2]:text-xl [&_li]:ml-5 [&_li]:list-disc">{lang !== "en" && <p className="rounded-2xl bg-sun-soft p-4">{t("This page is only in English for now. Message us on WhatsApp if you'd like it explained.")}</p>}<div lang="en" className="space-y-4"><h1 className="text-3xl">{title}</h1>{children}</div></article></Shell>;
}
