// Weather from Open-Meteo. The free service is for non-commercial use only, so the live app needs a paid key.
import { demoMode } from "./store.server";

export type Weather = { temp: number; feels: number; humidity: number; uv: number; code: number; day: boolean };
export const weatherOn = () => !!process.env["OPEN_METEO_API_KEY"] || demoMode();
const cache = new Map<string, { until: number; w: Weather }>();

async function call(kind: "" | "geocoding-", path: string, q: Record<string, string>) {
  const key = process.env["OPEN_METEO_API_KEY"];
  const host = key ? `customer-${kind}api.open-meteo.com` : `${kind}api.open-meteo.com`;
  const res = await fetch(`https://${host}${path}?${new URLSearchParams({ ...q, ...(key ? { apikey: key } : {}) })}`, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) { console.error("weather failed", res.status); throw new Error("weather"); }
  return res.json() as Promise<unknown>;
}

/** Location is rounded to about 11 km before it leaves our server, and is never stored with a customer. */
export async function weatherAt(lat: number, lon: number): Promise<Weather> {
  const la = lat.toFixed(1), lo = lon.toFixed(1), id = `${la},${lo}`, hit = cache.get(id);
  if (hit && hit.until > Date.now()) return hit.w;
  const d = (await call("", "/v1/forecast", {
    latitude: la, longitude: lo, timezone: "auto", forecast_days: "1",
    current: "temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,is_day", hourly: "uv_index",
  })) as { current: Record<string, number | string>; hourly: { time: string[]; uv_index: (number | null)[] } };
  const c = d.current, hour = d.hourly.time.findIndex((x) => x.slice(0, 13) === String(c["time"]).slice(0, 13));
  const w: Weather = { temp: Math.round(+c["temperature_2m"]!), feels: Math.round(+c["apparent_temperature"]!), humidity: Math.round(+c["relative_humidity_2m"]!), uv: Math.round(d.hourly.uv_index[hour] ?? 0), code: +c["weather_code"]!, day: c["is_day"] === 1 };
  if (![w.temp, w.feels, w.humidity, w.uv, w.code].every(Number.isFinite)) throw new Error("weather");
  if (cache.size > 2000) cache.clear();
  cache.set(id, { until: Date.now() + 15 * 60_000, w });
  return w;
}

export async function findCity(name: string, lang: string) {
  const d = (await call("geocoding-", "/v1/search", { name, count: "1", language: lang })) as { results?: { name: string; latitude: number; longitude: number }[] };
  const r = d.results?.[0];
  return r ? { place: r.name, lat: r.latitude, lon: r.longitude } : null;
}
