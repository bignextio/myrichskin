import { useRouterState } from "@tanstack/react-router";
import { Cloud, CloudFog, CloudLightning, CloudRain, LocateFixed, MoonStar, Snowflake, Sun } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { getWeather } from "@/lib/api";
import { sky, skinTip } from "@/lib/weather";
import { useT } from "./i18n";

type Spot = { lat: number; lon: number; place: string };
type W = NonNullable<Awaited<ReturnType<typeof getWeather>>>;
const KEY = "mrs-spot";
const icons = { Clear: Sun, Cloudy: Cloud, Foggy: CloudFog, Drizzle: CloudRain, Rain: CloudRain, Snow: Snowflake, Thunderstorm: CloudLightning } as const;

/** Asks for location only after a tap. The spot is kept on this phone, rounded to about 11 km. */
export function Weather() {
  const t = useT();
  const on = useRouterState({ select: (s) => (s.matches[0]?.loaderData as { weather?: boolean } | undefined)?.weather });
  const [w, setW] = useState<W | null>(null), [typing, setTyping] = useState(false), [city, setCity] = useState(""), [busy, setBusy] = useState(false), [note, setNote] = useState("");

  const load = useCallback(async (q: Spot | { city: string }, quiet = false) => {
    setBusy(true); setNote("");
    try {
      const r = await getWeather({ data: q });
      if (r) { setW(r); setTyping(false); try { localStorage.setItem(KEY, JSON.stringify(r.spot)); } catch { /* ignore */ } }
      else setNote(t("We couldn't find that place. Check the spelling."));
    } catch { if (!quiet) setNote(t("Weather isn't available right now.")); }
    setBusy(false);
  }, [t]);
  useEffect(() => {
    if (!on) return;
    try { const s = JSON.parse(localStorage.getItem(KEY) ?? "null") as Spot | null; if (s) void load(s, true); } catch { /* ignore */ }
  }, [on, load]);
  if (!on) return null;

  const locate = () => {
    if (!navigator.geolocation) return setTyping(true);
    setBusy(true); setNote("");
    navigator.geolocation.getCurrentPosition(
      (p) => void load({ lat: Math.round(p.coords.latitude * 10) / 10, lon: Math.round(p.coords.longitude * 10) / 10, place: "" }),
      () => { setBusy(false); setTyping(true); setNote(t("We couldn't get your location. Type your city instead.")); }, { timeout: 10_000, maximumAge: 1_800_000 });
  };
  const Icon = w ? (sky(w.code) === "Clear" && !w.day ? MoonStar : icons[sky(w.code)]) : Sun;
  return (
    <section aria-label={t("Weather and your skin")} className="rounded-3xl bg-night-soft p-5">
      {w && !typing ? (
        <>
          <div className="flex items-center gap-4"><Icon className="size-11 shrink-0" aria-hidden />
            <div className="min-w-0 flex-1"><p className="truncate font-semibold">{w.spot.place || t("Your location")}</p><p className="text-base">{t(sky(w.code))}. {t("Feels like {n}°C", { n: w.feels })}</p></div>
            <p className="font-display text-4xl font-bold">{w.temp}°</p></div>
          <p className="mt-3 text-base font-semibold">{t("UV {uv} · Humidity {h}%", { uv: w.uv, h: w.humidity })}</p>
          <p className="mt-1">{t(skinTip(w))}</p>
          <div className="mt-2 flex items-center justify-between gap-3 text-sm"><button className="min-h-11 font-semibold underline" onClick={() => setTyping(true)}>{t("Change place")}</button><a className="py-3 text-muted underline" href="https://open-meteo.com/" target="_blank" rel="noreferrer">Weather: Open-Meteo</a></div>
        </>
      ) : (
        <>
          <h2 className="text-xl">{t("Weather and your skin")}</h2>
          <p className="mt-1">{t("See today's sun, humidity and one tip for your skin.")}</p>
          {note && <p role="status" className="mt-3 font-semibold">{note}</p>}
          {typing && <form className="mt-3 flex items-end gap-2" onSubmit={(e: FormEvent) => { e.preventDefault(); if (city.trim().length > 1) void load({ city: city.trim() }); }}><label className="min-w-0 flex-1 font-semibold">{t("City")}<input className="field" maxLength={60} value={city} onChange={(e) => setCity(e.target.value)} /></label><button className="btn-light min-h-13" disabled={busy}>{t("Show")}</button></form>}
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1"><button className="btn-light" disabled={busy} onClick={locate}><LocateFixed className="size-5" aria-hidden />{t("Use my location")}</button>{!typing && <button className="min-h-12 font-semibold underline" onClick={() => setTyping(true)}>{t("Type a city")}</button>}</div>
        </>
      )}
    </section>
  );
}
