import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { offers } from "@/config/site";
import { planTable } from "@/i18n/plan";
import { uiTable } from "@/i18n/ui";
import { chooseLang, dictFor, langs, translator, type T } from "@/lib/lang";
import { buildPlan, teaser } from "@/lib/plan.server";
import { sky, skinTip } from "@/lib/weather";
import { questions, type Profile } from "@/lib/quiz";

const script = [/[\u0900-\u097F]/, /[\u0D00-\u0D7F]/, /[\u0C80-\u0CFF]/, /[\u0B80-\u0BFF]/, /[\u0C00-\u0C7F]/];
const slots = (s: string) => (s.match(/\{\w+\}|₹[\d,]+|\b112\b|SPF 50|PA\+{3}/g) ?? []).sort();

describe.each([["ui", uiTable], ["plan", planTable]])("%s translations", (_, table) => {
  it("are complete, in the right script, and keep numbers and blanks", () => {
    for (const [en, row] of Object.entries(table)) {
      expect(row, en).toHaveLength(5);
      row.forEach((v, i) => {
        expect(slots(v), `${en} → ${v}`).toEqual(slots(en));
        script.forEach((re, j) => { if (i !== j) expect(re.test(v.replace(/।/g, "")), `wrong script: ${v}`).toBe(false); });
        if (!/BHA/.test(en)) expect(script[i]!.test(v), `not translated: ${v}`).toBe(true);
      });
    }
  });
});

it("covers every text on the screens", () => {
  const used = new Set<string>();
  const files = [...["src/routes", "src/components", "src/lib"].flatMap((d) => readdirSync(d).filter((f) => /\.tsx?$/.test(f)).map((f) => `${d}/${f}`)), "src/router.tsx"].filter((f) => !f.includes("plan.server"));
  for (const f of files) {
    const s = readFileSync(f, "utf8");
    for (const m of s.matchAll(/\bt\("((?:[^"\\]|\\.)+)"/g)) used.add(m[1]!);
    for (const m of s.matchAll(/\bt\([^()"]*\? "([^"]+)"/g)) used.add(m[1]!);
    for (const m of s.matchAll(/<Message title="([^"]+)" text="([^"]+)"/g)) { used.add(m[1]!); used.add(m[2]!); }
  }
  for (const q of questions) { used.add(q.title); for (const x of q.options) { used.add(x.label); if (x.hint) used.add(x.hint); } }
  for (const x of [...Object.values(offers).map((v) => v.name), "Today", "Routine", "Check-in", "Guide", "Much worse", "Worse", "Same", "Better", "Much better", "Too many tries. Please wait a few minutes.", ...[0, 3, 45, 51, 61, 71, 95].map(sky), ...[[9, 50], [4, 50], [0, 20], [0, 90], [0, 50]].map(([uv, humidity]) => skinTip({ uv: uv!, humidity: humidity!, temp: 28 }))]) used.add(x);
  expect(used.size).toBeGreaterThan(150);
  expect([...used].filter((x) => !(x in uiTable))).toEqual([]);
});

it("covers every sentence a plan can contain", () => {
  const missing = new Set<string>(), used = new Set<string>();
  const spy: T = (x, v) => { used.add(x); if (!(x in planTable)) missing.add(x); return translator({})(x, v); };
  for (const type of ["oily", "combination", "dry", "normal"] as const) for (const concern of ["breakouts", "marks", "dull", "oil", "dryness", "lines"] as const) for (const sensitive of ["yes", "no"] as const) for (const climate of ["humid", "mild", "cold"] as const) for (const budget of ["low", "mid"] as const) for (const uses of [["none"], ["active"]] as const) for (const addOns of [[], ["guide", "coaching"]] as const) {
    const p = { type, concern, sensitive, climate, budget, uses: [...uses], allergies: ["fragrance", "aspirin", "other"], safety: ["none"] } as Profile;
    buildPlan(p, addOns, spy); teaser(p, spy); buildPlan({ ...p, allergies: ["none"] }, addOns, spy);
  }
  expect([...missing]).toEqual([]);
  expect(Object.keys(planTable).filter((k) => !used.has(k))).toEqual([]);
});

it("picks the language: ad link, then saved choice, then phone", () => {
  expect(chooseLang("ml", "hi", "ta-IN")).toBe("ml"); expect(chooseLang("xx", "hi", "ta-IN")).toBe("hi");
  expect(chooseLang(null, null, "ta-IN,en;q=0.8")).toBe("ta"); expect(chooseLang(null, null, "fr")).toBe("en");
  expect(langs).toHaveLength(6); expect(dictFor(uiTable, "te")["Total"]).toBe("మొత్తం");
});
