import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { basket, site, totalPaise, type OfferId } from "@/config/site";
import { emptyProgress, type Progress } from "./plan-types";
import { openDays } from "./booking";
import { canEnter, challengeDay, fullDays, startDay, type MyChallenge } from "./challenge";
import { needsDoctor, profileSchema } from "./quiz";

const token = z.string().regex(/^[0-9a-f]{48}$/);
const db = async () => (await import("./store.server")).store();

/** Small per-server limit against scripted abuse. Put a CDN limit in front as well if traffic grows. */
const hits = new Map<string, { n: number; until: number }>();
async function limit(what: string, max: number, minutes = 10) {
  const { getRequestIP } = await import("@tanstack/react-start/server");
  const key = `${what}:${getRequestIP({ xForwardedFor: true }) ?? "?"}`, now = Date.now();
  if (hits.size > 5000) for (const [k, v] of hits) if (v.until < now) hits.delete(k);
  const h = hits.get(key);
  if (!h || h.until < now) { hits.set(key, { n: 1, until: now + minutes * 60_000 }); return; }
  if (++h.n > max) throw new Error("Too many tries. Please wait a few minutes.");
}

export const getLang = createServerFn({ method: "GET" }).handler(async () => {
  const { requestLang } = await import("./lang.server");
  const { dictFor } = await import("./lang");
  const lang = requestLang();
  return { lang, weather: (await import("./weather.server")).weatherOn(), dict: dictFor((await import("@/i18n/ui")).uiTable, lang) };
});

/** Null when there is nothing to join. A database problem hides the card rather than the page. */
export const getChallenge = createServerFn({ method: "POST" }).handler(async () => {
  try { return await (await import("./challenge.server")).publicChallenge(await db()); } catch { console.error("challenge unavailable"); return null; }
});

export const getRules = createServerFn({ method: "POST" }).handler(async () => {
  try { return await (await import("./challenge.server")).rulesChallenge(await db()); } catch { return null; }
});

async function myChallenge(id: string): Promise<MyChallenge | null> {
  try {
    const e = await (await db()).entryOf(id);
    return e && { slot: e.slot, startsAt: e.challenge.starts_at, startDay: startDay(e.challenge.starts_at), prize: e.challenge.prize_on, entry: e.entry };
  } catch { console.error("challenge unavailable"); return null; }
}

export const sendEntry = createServerFn({ method: "POST" })
  .validator((d: unknown) => z.object({ token, text: z.string().trim().min(30).max(1500) }).parse(d))
  .handler(async ({ data }) => {
    await limit("entry", 20);
    const mine = await myChallenge(data.token), { indiaDate } = await import("./datetime");
    if (!mine?.prize || !canEnter(challengeDay(mine.startDay, indiaDate()))) return { ok: false as const };
    await (await db()).writeEntry(data.token, data.text);
    return { ok: true as const };
  });

export const submitQuiz = createServerFn({ method: "POST" })
  .validator((d: unknown) => z.object({
    profile: profileSchema, adultAndConsent: z.literal(true),
    source: z.record(z.string().max(20), z.string().max(300)).refine((s) => Object.keys(s).length <= 10),
  }).parse(d))
  .handler(async ({ data }) => {
    await limit("quiz", 40);
    const { getRequestHeader } = await import("@tanstack/react-start/server");
    const id = [...crypto.getRandomValues(new Uint8Array(24))].map((b) => b.toString(16).padStart(2, "0")).join("");
    const now = new Date().toISOString();
    await (await db()).addLead({
      token: id, created_at: now, consent_at: now, profile: data.profile,
      source: { ...data.source, ua: (getRequestHeader("user-agent") ?? "").slice(0, 300) },
      name: null, phone: null, email: null, checkout_at: null, paid_at: null, items: [], progress: {},
    });
    return { token: id };
  });

export const getResult = createServerFn({ method: "POST" })
  .validator((d: unknown) => z.object({ token }).parse(d))
  .handler(async ({ data }) => {
    const lead = await (await db()).lead(data.token);
    if (!lead) return null;
    return { paid: !!lead.paid_at, teaser: (await import("./plan.server")).teaser(lead.profile, await (await import("./lang.server")).planT()) };
  });

export const createOrder = createServerFn({ method: "POST" })
  .validator((d: unknown) => z.object({
    token, name: z.string().trim().min(2, "Enter your name").max(80),
    phone: z.string().regex(/^[6-9]\d{9}$/, "Enter a 10-digit mobile number"),
    email: z.string().trim().email().max(200).or(z.literal("")),
    addOns: z.array(z.enum(["guide", "coaching"])).max(2),
  }).parse(d))
  .handler(async ({ data }) => {
    await limit("order", 30);
    const s = await db(), lead = await s.lead(data.token);
    if (!lead) throw new Error("We couldn't find your quiz. Please take it again.");
    if (lead.paid_at) return { status: "paid" as const };
    if (needsDoctor(lead.profile)) throw new Error("Please see a doctor first. We can't sell you this plan.");
    const items = basket(data.addOns), amount = totalPaise(items);
    await s.patchLead(data.token, { name: data.name, phone: data.phone, email: data.email || null, checkout_at: lead.checkout_at ?? new Date().toISOString() });
    const { demoMode } = await import("./store.server");
    const pay = await import("./payments.server");
    // Reusing the open order means "Try again" can't charge twice.
    let orderId = (await s.openPayment(data.token, amount))?.order_id;
    if (!orderId) {
      orderId = demoMode() ? `order_demo_${crypto.randomUUID().slice(0, 8)}` : await pay.createRazorpayOrder(amount, items);
      await s.addPayment({ order_id: orderId, token: data.token, created_at: new Date().toISOString(), amount_paise: amount, items, status: "created", payment_id: null, captured_at: null });
    }
    return { status: "order" as const, demo: demoMode(), orderId, amount, keyId: demoMode() ? "" : pay.razorpayKeys().keyId };
  });

export const confirmPayment = createServerFn({ method: "POST" })
  .validator((d: unknown) => z.object({ token, orderId: z.string().max(64), paymentId: z.string().max(64), signature: z.string().max(256) }).parse(d))
  .handler(async ({ data }) => {
    const { demoMode } = await import("./store.server");
    const pay = await import("./payments.server");
    const row = await (await db()).payment({ order_id: data.orderId });
    if (!row || row.token !== data.token) return { ok: false as const };
    if (!demoMode()) {
      const { verifyPaymentSignature } = await import("./razorpay-signature");
      if (!(await verifyPaymentSignature({ ...data, keySecret: pay.razorpayKeys().keySecret }))) return { ok: false as const };
    }
    await pay.capture(data.orderId, data.paymentId);
    return { ok: true as const };
  });

export const getPlan = createServerFn({ method: "POST" })
  .validator((d: unknown) => z.object({ token }).parse(d))
  .handler(async ({ data }) => {
    const { setResponseHeaders } = await import("@tanstack/react-start/server");
    setResponseHeaders(new Headers({ "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer", "X-Robots-Tag": "noindex" }));
    const lead = await (await db()).lead(data.token);
    if (!lead?.paid_at) return null;
    const { buildPlan } = await import("./plan.server");
    return { name: lead.name ?? "", plan: buildPlan(lead.profile, lead.items.filter((i): i is Exclude<OfferId, "plan"> => i !== "plan"), await (await import("./lang.server")).planT()), progress: { ...emptyProgress, ...lead.progress } as Progress, challenge: await myChallenge(data.token) };
  });

const day = z.string().regex(/^([1-9]|[1-8]\d|90)$/);
export const saveProgress = createServerFn({ method: "POST" })
  .validator((d: unknown) => z.object({ token, progress: z.object({
    at: z.number().int().min(0),
    start: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
    done: z.record(day, z.array(z.enum(["am", "pm", "patch", "active"])).max(4)),
    water: z.record(day, z.number().int().min(0).max(16)).default({}), waterGoal: z.number().int().min(4).max(12).default(8),
    checks: z.record(z.string().regex(/^([1-9]|1[0-3])$/), z.object({ score: z.number().int().min(1).max(5), note: z.string().max(500) })),
  }) }).parse(d))
  .handler(async ({ data }) => {
    const s = await db();
    const lead = await s.lead(data.token);
    if (!lead?.paid_at) return { ok: false as const };
    if ((lead.progress.at ?? 0) > data.progress.at) return { ok: true as const }; // an older copy arriving late
    await s.patchLead(data.token, { progress: data.progress });
    return { ok: true as const };
  });

/** Finds a paid plan again on a new phone, from the mobile number and the Razorpay payment ID on the receipt. */
export const restorePlan = createServerFn({ method: "POST" })
  .validator((d: unknown) => z.object({ phone: z.string().regex(/^[6-9]\d{9}$/), paymentId: z.string().trim().min(8).max(64) }).parse(d))
  .handler(async ({ data }) => {
    await limit("restore", 8);
    const s = await db(), pay = await s.payment({ payment_id: data.paymentId });
    const lead = pay && (await s.lead(pay.token));
    return lead?.paid_at && lead.phone === data.phone ? { token: lead.token } : null;
  });

export const adminReport = createServerFn({ method: "POST" })
  .validator((d: unknown) => z.object({ key: z.string().max(200), days: z.number().int().min(1).max(90), appointment: z.object({ id: z.string().uuid(), status: z.enum(["confirmed", "done", "cancelled"]) }).optional(), challenge: z.object({
    fresh: z.boolean(), open: z.boolean(), slots: z.number().int().min(1).max(10000), starts_at: z.string().datetime({ offset: true }),
    prize_on: z.boolean(), prize_name: z.string().trim().max(80), prize_paise: z.number().int().min(0).max(1_000_000_000),
  }).refine((c) => !c.prize_on || (c.prize_name.length > 1 && c.prize_paise > 0)).optional() }).parse(d))
  .handler(async ({ data }) => {
    await limit("admin", 60);
    const secret = process.env["ADMIN_KEY"];
    const { safeEqual } = await import("./razorpay-signature");
    if (!secret || secret.length < 12 || !safeEqual(secret, data.key)) { await limit("admin-bad", 5); return null; }
    const s = await db(), { indiaDate } = await import("./datetime");
    if (data.appointment) await s.setAppointment(data.appointment.id, data.appointment.status);
    const appointments = (await s.appointmentsFrom(indiaDate())).filter((a) => a.status !== "cancelled").sort((a, b) => a.day.localeCompare(b.day) || site.appointments.times.indexOf(a.slot as never) - site.appointments.times.indexOf(b.slot as never));
    // Challenge tables come from db/002_challenge.sql; the rest of this page works without them.
    let challenge: Awaited<ReturnType<typeof s.challenge>> = null, entrants: { slot: number; name: string; phone: string; days: number; entry: string | null }[] = [], challengeReady = true;
    try {
      challenge = await s.challenge();
      if (data.challenge) {
        const { fresh, ...c } = data.challenge, taken = challenge && !fresh ? (await s.entries(challenge.id)).length : 0;
        await s.saveChallenge({ ...c, slots: Math.max(c.slots, taken), ...(challenge && !fresh ? { id: challenge.id } : {}) });
        challenge = await s.challenge();
      }
      if (challenge) entrants = await Promise.all((await s.entries(challenge.id)).sort((a, b) => a.slot - b.slot).map(async (e) => { const l = await s.lead(e.token); return { slot: e.slot, name: l?.name ?? "", phone: l?.phone ?? "", days: fullDays(l?.progress.done), entry: e.entry }; }));
    } catch { challengeReady = false; }
    const since = new Date(Date.now() - data.days * 86_400_000).toISOString();
    const [leads, pays] = await Promise.all([s.leadsSince(since), s.paymentsSince(since)]);
    const kept = pays.filter((p) => p.status === "captured");
    const customers = await Promise.all(kept.slice(0, 50).map(async (p) => {
      const l = await s.lead(p.token);
      return { orderId: p.order_id, at: p.captured_at!, name: l?.name ?? "", phone: l?.phone ?? "", items: p.items, amount: p.amount_paise, ad: l?.source["utm_content"] || l?.source["utm_campaign"] || "", lang: l?.source["lang"] ?? "en", start: l?.progress.start ?? null };
    }));
    return {
      challenge, entrants, challengeReady, appointments, quizzes: leads.length, doctor: leads.filter((l) => needsDoctor(l.profile)).length, checkouts: leads.filter((l) => l.checkout_at).length,
      sales: kept.length, revenue: kept.reduce((n, p) => n + p.amount_paise, 0), refunds: pays.length - kept.length,
      guide: kept.filter((p) => p.items.includes("guide")).length, coaching: kept.filter((p) => p.items.includes("coaching")).length, customers,
    };
  });

/** Mira's reply. The chat itself stays on the customer's phone. */
export const chat = createServerFn({ method: "POST" })
  .validator((d: unknown) => z.object({
    token: token.nullable(), turns: z.array(z.object({ from: z.enum(["me", "mira"]), text: z.string().min(1).max(1500) })).min(1).max(12),
  }).refine((x) => x.turns.at(-1)!.from === "me" && x.turns.at(-1)!.text.length <= 600).parse(d))
  .handler(async ({ data }) => {
    await limit("chat", 40);
    const { askMira } = await import("./mira.server");
    const lang = (await import("./lang.server")).requestLang();
    const lead = data.token ? await (await db()).lead(data.token) : null;
    const plan = lead?.paid_at ? (await import("./plan.server")).buildPlan(lead.profile, lead.items.filter((i): i is Exclude<OfferId, "plan"> => i !== "plan")) : null;
    return askMira(data.turns, lang, plan);
  });

export const freeSlots = createServerFn({ method: "POST" }).handler(async () => {
  const days = openDays(), taken = (await (await db()).appointmentsFrom(days[0]!)).filter((a) => a.status !== "cancelled");
  return days.map((day) => ({ day, times: site.appointments.times.filter((t) => !taken.some((a) => a.day === day && a.slot === t)) as string[] }));
});

export const bookCall = createServerFn({ method: "POST" })
  .validator((d: unknown) => z.object({
    day: z.string().max(10), slot: z.string().max(20), name: z.string().trim().min(2).max(80), phone: z.string().regex(/^[6-9]\d{9}$/), topic: z.string().trim().max(500),
  }).parse(d))
  .handler(async ({ data }) => {
    await limit("book", 5, 60);
    if (!openDays().includes(data.day) || !(site.appointments.times as readonly string[]).includes(data.slot)) return { ok: false as const };
    const lang = (await import("./lang.server")).requestLang();
    return { ok: await (await db()).addAppointment({ ...data, id: crypto.randomUUID(), created_at: new Date().toISOString(), lang, status: "requested" }) };
  });

/** Nothing here is stored. Null means the city wasn't found. */
export const getWeather = createServerFn({ method: "POST" })
  .validator((d: unknown) => z.union([
    z.object({ lat: z.number().min(-90).max(90), lon: z.number().min(-180).max(180), place: z.string().max(80) }),
    z.object({ city: z.string().trim().min(2).max(60) }),
  ]).parse(d))
  .handler(async ({ data }) => {
    await limit("weather", 40);
    const w = await import("./weather.server");
    if (!w.weatherOn()) throw new Error("Weather is off");
    const found = "city" in data ? await w.findCity(data.city, (await import("./lang.server")).requestLang()) : data;
    if (!found) return null;
    const spot = { lat: Math.round(found.lat * 10) / 10, lon: Math.round(found.lon * 10) / 10, place: found.place };
    return { ...(await w.weatherAt(spot.lat, spot.lon)), spot };
  });
