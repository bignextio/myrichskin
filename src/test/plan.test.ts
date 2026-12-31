import { describe, expect, it } from "vitest";
import { basket, totalPaise } from "@/config/site";
import { buildPlan, pickActive, teaser } from "@/lib/plan.server";
import { dayNumber, isActiveNight, tasksFor } from "@/lib/plan-types";
import { profileSchema, questions, type Profile } from "@/lib/quiz";
import { verdict } from "@/lib/verdict";

const base: Profile = { type: "oily", concern: "breakouts", sensitive: "no", uses: ["cleanser"], budget: "mid", climate: "humid", allergies: ["none"], safety: ["none"] };
const vals = (i: number) => questions[i]!.options.map((o) => o.value);
/** Every combination of the answers that change the routine. */
function* everyone(): Generator<Profile> {
  for (const type of vals(0)) for (const concern of vals(1)) for (const sensitive of vals(2)) for (const use of vals(3)) for (const budget of vals(4)) for (const climate of vals(5)) for (const al of [["none"], ["aspirin"], ["fragrance", "aspirin", "other"]])
    yield profileSchema.parse({ type, concern, sensitive, uses: [use], budget, climate, allergies: al, safety: ["none"] });
}

describe("plan rules", () => {
  it("stay safe for every combination of answers", () => {
    let n = 0;
    for (const p of everyone()) {
      const plan = buildPlan(p, ["guide", "coaching"]), a = plan.active?.name ?? "";
      if (p.allergies.includes("aspirin")) expect(a).not.toMatch(/salicylic/i);
      if (p.sensitive !== "no") { expect(a).not.toMatch(/salicylic|lactic/i); expect(plan.active?.nights ?? 0).toBeLessThanOrEqual(2); }
      if (p.allergies.includes("fragrance")) expect(plan.am[1]!.what).toMatch(/fragrance-free/);
      expect(plan.am.at(-1)!.title).toBe("Sunscreen");
      expect(JSON.stringify(plan)).not.toMatch(/undefined|cure/i);
      expect(teaser(p).insights.length).toBeGreaterThan(0);
      n++;
    }
    expect(n).toBe(4 * 6 * 3 * 5 * 3 * 4 * 3);
  });
  it("never sells to people who need a doctor", () => {
    for (const s of ["pregnant", "treatment", "painful", "reaction"] as const) { expect(() => buildPlan({ ...base, safety: [s] }, [])).toThrow(); expect(teaser({ ...base, safety: [s] }).doctor).toBe(true); }
  });
  it("rejects 'none' mixed with another answer", () => expect(profileSchema.safeParse({ ...base, safety: ["none", "pregnant"] }).success).toBe(false));
  it("starts the active on day 8 after a patch test", () => {
    const plan = buildPlan(base, []); expect(pickActive(base)?.name).toBe("Salicylic acid 2%");
    expect([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14].filter((d) => isActiveNight(plan, d))).toEqual([8, 11]);
    expect(tasksFor(plan, 5).map((t) => t.id)).toEqual(["am", "pm", "patch"]);
  });
  it("only includes what was bought", () => { const p = buildPlan(base, []); expect([p.days, p.guide, p.coaching]).toEqual([30, null, false]); expect(buildPlan(base, ["coaching"]).days).toBe(90); });
});
it("prices", () => { expect([[], ["guide"], ["coaching"], ["coaching", "guide"]].map((a) => totalPaise(basket(a as never)) / 100)).toEqual([399, 598, 1198, 1397]); });
it("counts days", () => { expect(dayNumber("2026-12-31", "2026-12-31", 30)).toBe(1); expect(dayNumber("2026-12-31", "2027-01-02", 30)).toBe(3); expect(dayNumber("2026-01-01", "2026-12-31", 30)).toBe(30); });
it("ad test rule", () => { expect(verdict(1000, 0)).toMatch(/Keep/); expect(verdict(2500, 0)).toMatch(/Stop/); expect(verdict(3400, 10)).toMatch(/Scale/); expect(verdict(5000, 10)).toMatch(/Improve/); expect(verdict(7000, 10)).toMatch(/Stop/); });
