/** WMO weather codes, grouped into words people use. */
export const sky = (code: number) =>
  code <= 1 ? "Clear" : code <= 3 ? "Cloudy" : code <= 48 ? "Foggy" : code <= 57 ? "Drizzle" : (code >= 71 && code <= 77) || code === 85 || code === 86 ? "Snow" : code >= 95 ? "Thunderstorm" : "Rain";

/** One tip, the most useful for skin first. UV 3 is where the WHO advises sun protection. */
export const skinTip = (w: { uv: number; humidity: number; temp: number }) =>
  w.uv >= 8 ? "Very strong sun. Stay in the shade when you can, and reapply sunscreen every 2 hours outdoors."
  : w.uv >= 3 ? "The sun is strong enough to need sunscreen now. Reapply every 2 hours outdoors."
  : w.humidity <= 35 ? "The air is dry. Moisturise while your skin is still slightly damp."
  : w.humidity >= 75 ? "It's humid. Thin layers will feel more comfortable."
  : "Easy weather for your skin. Keep to your usual routine.";
