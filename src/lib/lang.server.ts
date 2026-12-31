import { getCookie, getRequest, setCookie } from "@tanstack/react-start/server";
import { chooseLang, dictFor, isLang, LANG_COOKIE, translator } from "./lang";

export function requestLang() {
  const req = getRequest(), param = new URL(req.url).searchParams.get("lang");
  const lang = chooseLang(param, getCookie(LANG_COOKIE), req.headers.get("accept-language"));
  if (isLang(param)) setCookie(LANG_COOKIE, param, { path: "/", maxAge: 31_536_000, sameSite: "lax" });
  return lang;
}
export async function planT() {
  return translator(dictFor((await import("@/i18n/plan")).planTable, requestLang()));
}
