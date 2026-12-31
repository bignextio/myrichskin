// Turns quiz answers into a routine with fixed rules (no AI), so every plan can be checked in advance.
// Have a dermatologist review this file before selling. No brand names and no medical claims.
import type { AddOn } from "@/config/site";
import type { T } from "./lang";
import { needsDoctor, type Profile } from "./quiz";
import type { GuideRow, Plan, Step, Teaser } from "./plan-types";

const english: T = (text, vars) => text.replace(/\{(\w+)\}/g, (m, k: string) => String(vars?.[k] ?? m));

const typeName = { oily: "Oily skin", combination: "Combination skin", dry: "Dry skin", normal: "Balanced skin" } as const;
const concernName = {
  breakouts: "mild breakouts", marks: "uneven tone", dull: "dullness", oil: "extra shine", dryness: "dryness", lines: "fine lines",
} as const;

type Active = { name: string; why: string; how: string; nights: number };

/** One gentle active at most. Sensitive skin never gets an acid exfoliant; aspirin allergy never gets salicylic acid. */
export function pickActive(p: Profile, t: T = english): Active | null {
  const gentle = p.sensitive !== "no";
  const nights = gentle ? 2 : 3;
  const niacinamide = { name: "Niacinamide 5% serum", why: t("Helps with the look of shine and uneven tone, and is usually well tolerated."), how: t("2 to 3 drops on dry skin, before moisturiser."), nights };
  const azelaic = { name: "Azelaic acid 10%", why: t("Suits skin that marks easily or gets clogged."), how: t("A pea-sized amount after moisturiser. Mild tingling can happen; burning is a sign to wash it off."), nights };
  switch (p.concern) {
    case "breakouts":
      return gentle || p.allergies.includes("aspirin")
        ? azelaic
        : { name: "Salicylic acid 2%", why: t("Helps clear oil and dead skin from inside pores."), how: t("A thin layer on breakout-prone areas only, then moisturiser."), nights: 2 };
    case "marks": return azelaic;
    case "dull": return gentle ? niacinamide : { name: "Lactic acid 5%", why: t("Loosens dull surface skin so it feels smoother."), how: t("A thin layer on dry skin, then moisturiser. Sunscreen the next day is a must."), nights: 1 };
    case "oil": case "lines": return niacinamide;
    case "dryness": return null;
  }
}

function basics(p: Profile, t: T) {
  const rich = p.type === "dry" || p.climate === "cold";
  const light = !rich && (p.type === "oily" || p.type === "combination" || p.climate === "humid");
  const free = p.allergies.includes("fragrance") || p.sensitive !== "no" ? ` ${t("(fragrance-free)")}` : "";
  const salicylate = p.allergies.includes("aspirin") ? ` ${t("Check with your doctor or pharmacist about sunscreens with octisalate or homosalate, as they are salicylates.")}` : "";
  return {
    cleanser: { name: (rich ? t("Cream or lotion cleanser") : t("Gentle gel cleanser")) + free, how: t("Massage for 30 seconds with lukewarm water, then pat dry. Skin shouldn't feel squeaky or tight.") },
    moisturiser: { name: (rich ? t("Cream with ceramides or glycerin") : light ? t("Light gel moisturiser") : t("Lotion with glycerin")) + free, how: rich ? t("Put it on while skin is still slightly damp.") : t("A pea to almond-sized amount. Oily skin needs this too.") },
    sunscreen: { name: (light ? t("Gel or fluid sunscreen, SPF 50, PA+++ or higher") : t("Cream sunscreen, SPF 50, PA+++ or higher")) + free, how: `${t("Two finger-lengths for face and neck, 15 minutes before going out. Reapply every 2 hours outdoors.")}${salicylate}` },
  };
}

export function teaser(p: Profile, t: T = english): Teaser {
  const insights: string[] = [];
  if (!p.uses.includes("sunscreen")) insights.push(t("You don't use sunscreen yet. For most routines it's the most useful thing to add."));
  if (!p.uses.includes("moisturiser") && (p.type === "oily" || p.type === "combination")) insights.push(t("You're skipping moisturiser. Oily skin still needs a light one, especially with a serum."));
  if (p.uses.includes("active")) insights.push(t("You already use a serum or acid. Your plan pauses it first, so you can tell what's helping."));
  if (p.sensitive !== "no") insights.push(t("Your skin reacts to new products, so your plan adds one thing at a time, on fewer nights."));
  if (p.budget === "low") insights.push(t("Under ₹500 is enough to start if you buy in the right order. Your plan sets that order."));
  insights.push(p.climate === "humid" ? t("In humid weather, gels and fluids usually feel better than creams.") : p.climate === "cold" ? t("In cold, dry air, how you moisturise matters more than another serum.") : t("Your weather decides texture: your plan picks gel, lotion or cream for you."));
  return { label: t("{type}. Focus: {concern}", { type: t(typeName[p.type]), concern: t(concernName[p.concern]) }), insights: insights.slice(0, 3), doctor: needsDoctor(p) };
}

export function buildPlan(p: Profile, addOns: readonly AddOn[], t: T = english): Plan {
  if (needsDoctor(p)) throw new Error("This profile needs a doctor, not a plan");
  const b = basics(p, t);
  const active = pickActive(p, t);
  const amWash = p.type === "oily" || p.type === "combination";
  const am: Step[] = [
    amWash ? { id: "cleanse", title: t("Cleanse"), what: b.cleanser.name, how: b.cleanser.how } : { id: "cleanse", title: t("Rinse"), what: t("Lukewarm water"), how: t("Your skin doesn't need face wash twice a day.") },
    { id: "moisturise", title: t("Moisturise"), what: b.moisturiser.name, how: b.moisturiser.how },
    { id: "protect", title: t("Sunscreen"), what: b.sunscreen.name, how: b.sunscreen.how },
  ];
  const pm: Step[] = [
    { id: "cleanse", title: t("Cleanse"), what: b.cleanser.name, how: `${b.cleanser.how} ${t("Take off sunscreen and makeup fully.")}` },
    { id: "moisturise", title: t("Moisturise"), what: b.moisturiser.name, how: b.moisturiser.how },
  ];
  const days = addOns.includes("coaching") ? 90 : 30;
  const phases = [
    { from: 1, to: 7, title: t("Settle"), text: [t("Only the basics."), p.uses.includes("active") && t("Pause the serum, acid or retinol you use now."), active ? t("Patch test the new product on days 5 to 7.") : t("Let your skin get used to a steady routine.")].filter(Boolean).join(" ") },
    { from: 8, to: 21, title: active ? t("Add one") : t("Stay steady"), text: active ? t("Start {product}. Nights a week: {n}. Nothing else new.", { product: active.name, n: active.nights }) : t("Same routine, every day. Moisturise twice if skin feels tight.") },
    { from: 22, to: 30, title: t("Review"), text: t("Compare your weekly check-ins. Keep what feels good and drop what doesn't.") },
    ...(days === 90 ? [
      { from: 31, to: 60, title: t("Hold"), text: t("Keep the same routine so you can judge it fairly. Replace products only when they run out.") },
      { from: 61, to: 90, title: t("Simplify"), text: t("Decide what stays for the long run. If your main concern hasn't changed, see a dermatologist.") },
    ] : []),
  ];
  const buyOrder = [
    !p.uses.includes("sunscreen") && b.sunscreen.name, !p.uses.includes("cleanser") && b.cleanser.name,
    !p.uses.includes("moisturiser") && b.moisturiser.name, active && active.name,
  ].filter((x): x is string => !!x);
  return {
    label: teaser(p, t).label, days, am, pm, active, phases, buyOrder,
    buyNote: p.budget === "low" && active ? t("On your budget, get the basics first. {product} can wait until next month.", { product: active.name }) : t("Finish what you already have if your skin is comfortable with it."),
    avoid: [
      ...(active ? [t("Any second acid, scrub, vitamin C or retinol during these 30 days")] : [t("Scrubs and acids while skin feels dry")]),
      t("Lemon, toothpaste, baking soda and steroid creams bought without a prescription"),
      ...(p.allergies.includes("fragrance") ? [t("Anything listing parfum, fragrance or essential oils")] : []),
      ...(p.allergies.includes("aspirin") ? [t("Salicylic acid, BHA, and willow bark")] : []),
      ...(p.allergies.includes("other") ? [t("The ingredient you react to: read every label, including on products suggested here")] : []),
    ],
    stopIf: t("Stop and see a doctor if you get swelling, blisters, strong burning, or a rash that spreads or lasts more than two days. For swelling of the lips or face, or trouble breathing, get emergency help (112)."),
    guide: addOns.includes("guide") ? guide(p, b, active, t) : null,
    coaching: addOns.includes("coaching"),
  };
}

// Price bands are planning estimates for Indian online shops. Check them before launch.
function guide(p: Profile, b: ReturnType<typeof basics>, active: Active | null, t: T): GuideRow[] {
  const rows: GuideRow[] = [
    { name: b.sunscreen.name, price: t("₹250 to ₹500 for 50 g"), look: t("SPF 50 and PA+++ or more on the front, and a recent manufacturing date."), skip: t("“Tone-up” or “whitening” versions.") },
    { name: b.cleanser.name, price: t("₹150 to ₹350 for 100 ml"), look: t("Glycerin near the top of the list."), skip: t("Scrub beads, menthol and bar soap.") },
    { name: b.moisturiser.name, price: t("₹150 to ₹400 for 100 g"), look: t("Glycerin, ceramides or hyaluronic acid."), skip: t("Paying extra for gold, pearl or “stem cell” claims.") },
  ];
  if (active) rows.push({ name: active.name, price: t("₹300 to ₹600 for 30 ml"), look: t("The exact percentage printed on the pack."), skip: t("Serums that combine several strong actives.") });
  if (p.budget === "low") rows.push({ name: t("To stay under ₹500"), price: "", look: t("Buy sunscreen and a basic moisturiser first, in small packs."), skip: t("Toner, eye cream, sheet masks and night cream.") });
  return rows;
}
