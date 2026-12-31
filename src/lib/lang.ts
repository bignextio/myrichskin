/** English text is the key. Translations live in src/i18n, in this order after English. */
export const langs = [
  ["en", "English"], ["hi", "हिन्दी"], ["ml", "മലയാളം"], ["kn", "ಕನ್ನಡ"], ["ta", "தமிழ்"], ["te", "తెలుగు"],
] as const;
export type Lang = (typeof langs)[number][0];
export type Dict = Record<string, string>;
/** [Hindi, Malayalam, Kannada, Tamil, Telugu] */
export type Table = Record<string, readonly [string, string, string, string, string]>;
export type T = (text: string, vars?: Record<string, string | number>) => string;

export const isLang = (v: unknown): v is Lang => langs.some(([c]) => c === v);
export const LANG_COOKIE = "mrs-lang";

export function dictFor(table: Table, lang: Lang): Dict {
  const i = langs.findIndex(([c]) => c === lang) - 1;
  return i < 0 ? {} : Object.fromEntries(Object.entries(table).map(([k, v]) => [k, v[i]!]));
}
export const translator = (dict: Dict): T => (text, vars) =>
  (dict[text] ?? text).replace(/\{(\w+)\}/g, (m, k: string) => String(vars?.[k] ?? m));

/** ?lang= in the link wins (use it in ads), then the saved choice, then the phone's language. */
export function chooseLang(param: string | null | undefined, cookie: string | null | undefined, accept: string | null | undefined): Lang {
  if (isLang(param)) return param;
  if (isLang(cookie)) return cookie;
  const first = accept?.slice(0, 2).toLowerCase();
  return isLang(first) ? first : "en";
}
