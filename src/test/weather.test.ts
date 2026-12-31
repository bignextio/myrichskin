import { afterEach, expect, it, vi } from "vitest";
import { weatherAt, weatherOn } from "@/lib/weather.server";
import { sky } from "@/lib/weather";
afterEach(() => { vi.unstubAllGlobals(); delete process.env["OPEN_METEO_API_KEY"]; delete process.env["DEMO_MODE"]; });
it("uses the paid service, a rounded location and this hour's UV, then the cache", async () => {
  expect(weatherOn()).toBe(false); process.env["OPEN_METEO_API_KEY"] = "k"; expect(weatherOn()).toBe(true);
  const f = vi.fn(async (_url: string) => Response.json({ current: { time: "2026-12-31T12:15", temperature_2m: 27.6, apparent_temperature: 29.2, relative_humidity_2m: 41, weather_code: 2, is_day: 1 }, hourly: { time: ["2026-12-31T11:00", "2026-12-31T12:00"], uv_index: [5, 7.4] } }));
  vi.stubGlobal("fetch", f);
  expect(await weatherAt(12.97164, 77.59456)).toEqual({ temp: 28, feels: 29, humidity: 41, uv: 7, code: 2, day: true });
  await weatherAt(12.98, 77.6); expect(f).toHaveBeenCalledTimes(1);
  expect(f.mock.calls[0]![0]).toMatch(/customer-api\.open-meteo\.com.*latitude=13\.0&longitude=77\.6.*apikey=k/);
});
it("names every weather code", () => { expect([0, 2, 45, 53, 63, 75, 81, 86, 99].map(sky)).toEqual(["Clear", "Cloudy", "Foggy", "Drizzle", "Rain", "Snow", "Rain", "Snow", "Thunderstorm"]); });
