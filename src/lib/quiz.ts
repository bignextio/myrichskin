import { z } from "zod";

const o = <T extends string>(value: T, label: string, hint?: string) => ({ value, label, hint });

/** Eight one-tap questions. The answers drive src/lib/plan.server.ts. */
export const questions = [
  { id: "type", multi: false, title: "By afternoon, how does your face feel?", options: [
    o("oily", "Shiny all over"), o("combination", "Oily T-zone, normal or dry cheeks"),
    o("dry", "Tight, flaky or rough"), o("normal", "Comfortable most days"),
  ] },
  { id: "concern", multi: false, title: "What would you like to work on first?", options: [
    o("breakouts", "Mild breakouts or blackheads"), o("marks", "Uneven tone or leftover marks"), o("dull", "Dullness or rough texture"),
    o("oil", "Extra shine"), o("dryness", "Dryness"), o("lines", "Fine lines"),
  ] },
  { id: "sensitive", multi: false, title: "Do new products often sting or turn your skin red?", options: [
    o("yes", "Yes, often"), o("sometimes", "Sometimes"), o("no", "Rarely or never"),
  ] },
  { id: "uses", multi: true, title: "What do you use now?", options: [
    o("cleanser", "Face wash"), o("moisturiser", "Moisturiser"), o("sunscreen", "Sunscreen"),
    o("active", "A serum, acid or retinol"), o("none", "None of these"),
  ] },
  { id: "budget", multi: false, title: "How much can you spend on products to get started?", options: [
    o("low", "Under ₹500"), o("mid", "₹500 to ₹1,000"), o("high", "Over ₹1,000"),
  ] },
  { id: "climate", multi: false, title: "What's the weather like where you live?", options: [
    o("humid", "Humid", "Kochi, Mumbai, Goa, Chennai"), o("hot-dry", "Hot and dry", "Jaipur, Ahmedabad, Nagpur"),
    o("mild", "Mild", "Bengaluru, Pune"), o("cold", "Cold or dry winter", "Delhi winters, the hills"),
  ] },
  { id: "allergies", multi: true, title: "Any known allergies?", options: [
    o("fragrance", "Fragrance or essential oils"), o("aspirin", "Aspirin or salicylates"),
    o("other", "Another skincare ingredient"), o("none", "None that I know of"),
  ] },
  { id: "safety", multi: true, title: "Does any of this apply to you right now?", options: [
    o("pregnant", "Pregnant, trying, or breastfeeding"), o("treatment", "Using a prescription skin treatment"),
    o("painful", "Painful, deep or scarring acne"), o("reaction", "A rash, open sores or swelling"), o("none", "None of these"),
  ] },
] as const;

const one = <T extends readonly { value: string }[]>(opts: T) => z.enum(opts.map((x) => x.value) as [T[number]["value"], ...T[number]["value"][]]);
const many = <T extends readonly { value: string }[]>(opts: T) =>
  z.array(one(opts)).min(1).max(opts.length).refine((v) => !(v as string[]).includes("none") || v.length === 1, "“None” can't be combined");

export const profileSchema = z.object({
  type: one(questions[0].options), concern: one(questions[1].options), sensitive: one(questions[2].options),
  uses: many(questions[3].options), budget: one(questions[4].options), climate: one(questions[5].options),
  allergies: many(questions[6].options), safety: many(questions[7].options),
});
export type Profile = z.infer<typeof profileSchema>;

/** People we send to a doctor instead of selling a plan to. */
export const needsDoctor = (p: Pick<Profile, "safety">) => !p.safety.includes("none");
