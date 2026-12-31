// Data access. Supabase in production; an in-memory copy when DEMO_MODE=1, which resets on restart.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { OfferId } from "@/config/site";
import type { Challenge, Entry } from "./challenge";
import type { Progress } from "./plan-types";
import type { Profile } from "./quiz";

export type Lead = {
  token: string; created_at: string; consent_at: string; profile: Profile; source: Record<string, string>;
  name: string | null; phone: string | null; email: string | null; checkout_at: string | null; paid_at: string | null;
  items: OfferId[]; progress: Partial<Progress>;
};
export type Payment = {
  order_id: string; token: string; created_at: string; amount_paise: number; items: OfferId[];
  status: "created" | "failed" | "captured" | "refunded"; payment_id: string | null; captured_at: string | null;
};
export type Appointment = { id: string; created_at: string; day: string; slot: string; name: string; phone: string; topic: string; lang: string; status: "requested" | "confirmed" | "done" | "cancelled" };
export interface Store {
  /** The current (newest) challenge. */
  challenge(): Promise<Challenge | null>;
  /** Updates a challenge, or adds a new one when there is no id. */
  saveChallenge(c: Omit<Challenge, "id"> & { id?: number }): Promise<void>;
  entries(challengeId: number): Promise<Entry[]>;
  entryOf(token: string): Promise<(Entry & { challenge: Challenge }) | null>;
  /** False when the slot or the person is already in. */
  addEntry(e: Entry): Promise<boolean>;
  writeEntry(token: string, text: string): Promise<void>;
  dropEntry(token: string): Promise<void>;
  /** False when the time is already taken. */
  addAppointment(a: Appointment): Promise<boolean>;
  appointmentsFrom(day: string): Promise<Appointment[]>;
  setAppointment(id: string, status: Appointment["status"]): Promise<void>;
  addLead(l: Lead): Promise<void>;
  lead(token: string): Promise<Lead | null>;
  patchLead(token: string, p: Partial<Lead>): Promise<void>;
  addPayment(p: Payment): Promise<void>;
  payment(by: { order_id: string } | { payment_id: string }): Promise<Payment | null>;
  openPayment(token: string, amount: number): Promise<Payment | null>;
  /** Changes status only when it is currently one of `from`. True when this call made the change. */
  movePayment(orderId: string, from: Payment["status"][], patch: Partial<Payment>): Promise<boolean>;
  leadsSince(iso: string): Promise<Lead[]>;
  paymentsSince(iso: string): Promise<Payment[]>;
}

export const demoMode = () => process.env["DEMO_MODE"] === "1";

export function memoryStore(): Store {
  const leads = new Map<string, Lead>();
  const pays = new Map<string, Payment>();
  const calls: Appointment[] = [];
  const rounds: Challenge[] = [], entries: Entry[] = [];
  return {
    async challenge() { return structuredClone(rounds.at(-1) ?? null); },
    async saveChallenge(c) { const old = rounds.find((r) => r.id === c.id); if (old) Object.assign(old, c); else rounds.push({ ...c, id: rounds.length + 1 }); },
    async entries(id) { return structuredClone(entries.filter((e) => e.challenge_id === id)); },
    async entryOf(token) { const e = entries.find((x) => x.token === token); return e ? structuredClone({ ...e, challenge: rounds.find((r) => r.id === e.challenge_id)! }) : null; },
    async addEntry(e) { if (entries.some((x) => x.token === e.token || (x.challenge_id === e.challenge_id && x.slot === e.slot))) return false; entries.push({ ...e }); return true; },
    async writeEntry(token, text) { const e = entries.find((x) => x.token === token); if (e) { e.entry = text; e.entered_at = new Date().toISOString(); } },
    async dropEntry(token) { const i = entries.findIndex((x) => x.token === token); if (i >= 0) entries.splice(i, 1); },
    async addAppointment(a) { if (calls.some((c) => c.day === a.day && c.slot === a.slot && c.status !== "cancelled")) return false; calls.push({ ...a }); return true; },
    async appointmentsFrom(day) { return structuredClone(calls.filter((c) => c.day >= day)); },
    async setAppointment(id, status) { const c = calls.find((x) => x.id === id); if (c) c.status = status; },
    async addLead(l) { leads.set(l.token, structuredClone(l)); },
    async lead(t) { return structuredClone(leads.get(t) ?? null); },
    async patchLead(t, p) { const l = leads.get(t); if (l) Object.assign(l, structuredClone(p)); },
    async addPayment(p) { pays.set(p.order_id, { ...p }); },
    async payment(by) { return structuredClone([...pays.values()].find((p) => ("order_id" in by ? p.order_id === by.order_id : p.payment_id === by.payment_id)) ?? null); },
    async openPayment(t, a) { return structuredClone([...pays.values()].find((p) => p.token === t && p.amount_paise === a && (p.status === "created" || p.status === "failed")) ?? null); },
    async movePayment(id, from, patch) { const p = pays.get(id); if (!p || !from.includes(p.status)) return false; Object.assign(p, patch); return true; },
    async leadsSince(iso) { return structuredClone([...leads.values()].filter((l) => l.created_at >= iso).reverse()); },
    async paymentsSince(iso) { return structuredClone([...pays.values()].filter((p) => p.captured_at && p.captured_at >= iso).reverse()); },
  };
}

function supabaseStore(db: SupabaseClient): Store {
  const fail = (what: string, error: { code?: string } | null) => {
    if (error) { console.error(`store: ${what} failed`, error.code); throw new Error("Something went wrong. Please try again."); }
  };
  async function all<T>(table: string, col: string, iso: string): Promise<T[]> {
    const rows: T[] = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await db.from(table).select("*").gte(col, iso).order(col, { ascending: false }).range(from, from + 999);
      fail(`list ${table}`, error);
      rows.push(...((data ?? []) as T[]));
      if ((data?.length ?? 0) < 1000) return rows;
    }
  }
  return {
    async challenge() { const { data, error } = await db.from("mrs_challenges").select("*").order("id", { ascending: false }).limit(1).maybeSingle(); fail("get challenge", error); return data as Challenge | null; },
    async saveChallenge({ id, ...c }) { fail("save challenge", (id ? await db.from("mrs_challenges").update(c).eq("id", id) : await db.from("mrs_challenges").insert(c)).error); },
    async entries(id) {
      const rows: Entry[] = [];
      for (let from = 0; ; from += 1000) { const { data, error } = await db.from("mrs_entries").select("*").eq("challenge_id", id).order("slot").range(from, from + 999); fail("list entries", error); rows.push(...((data ?? []) as Entry[])); if ((data?.length ?? 0) < 1000) return rows; }
    },
    async entryOf(token) { const { data, error } = await db.from("mrs_entries").select("*, challenge:mrs_challenges(*)").eq("token", token).maybeSingle(); fail("get entry", error); return data as (Entry & { challenge: Challenge }) | null; },
    async addEntry(e) { const { error } = await db.from("mrs_entries").insert(e); if (error?.code === "23505") return false; fail("add entry", error); return true; },
    async writeEntry(token, text) { fail("write entry", (await db.from("mrs_entries").update({ entry: text, entered_at: new Date().toISOString() }).eq("token", token)).error); },
    async dropEntry(token) { fail("drop entry", (await db.from("mrs_entries").delete().eq("token", token)).error); },
    async addAppointment(a) { const { error } = await db.from("mrs_appointments").insert(a); if (error?.code === "23505") return false; fail("add appointment", error); return true; },
    async appointmentsFrom(day) { const { data, error } = await db.from("mrs_appointments").select("*").gte("day", day).order("day").limit(500); fail("list appointments", error); return (data ?? []) as Appointment[]; },
    async setAppointment(id, status) { fail("update appointment", (await db.from("mrs_appointments").update({ status }).eq("id", id)).error); },
    async addLead(l) { fail("add lead", (await db.from("mrs_leads").insert(l)).error); },
    async lead(t) { const { data, error } = await db.from("mrs_leads").select("*").eq("token", t).maybeSingle(); fail("get lead", error); return data as Lead | null; },
    async patchLead(t, p) { fail("update lead", (await db.from("mrs_leads").update(p).eq("token", t)).error); },
    async addPayment(p) { fail("add payment", (await db.from("mrs_payments").insert(p)).error); },
    async payment(by) {
      const [col, v] = "order_id" in by ? ["order_id", by.order_id] : ["payment_id", by.payment_id];
      const { data, error } = await db.from("mrs_payments").select("*").eq(col, v).maybeSingle(); fail("get payment", error); return data as Payment | null;
    },
    async openPayment(t, a) {
      const { data, error } = await db.from("mrs_payments").select("*").eq("token", t).eq("amount_paise", a).in("status", ["created", "failed"]).limit(1).maybeSingle();
      fail("open payment", error); return data as Payment | null;
    },
    async movePayment(id, from, patch) {
      const { data, error } = await db.from("mrs_payments").update(patch).eq("order_id", id).in("status", from).select("order_id");
      fail("move payment", error); return !!data?.length;
    },
    leadsSince: (iso) => all<Lead>("mrs_leads", "created_at", iso),
    paymentsSince: (iso) => all<Payment>("mrs_payments", "captured_at", iso),
  };
}

const g = globalThis as { __mrsStore?: Store };
export function store(): Store {
  if (g.__mrsStore) return g.__mrsStore;
  if (demoMode()) {
    g.__mrsStore = memoryStore(); // a sample challenge, so the demo shows every part
    void g.__mrsStore.saveChallenge({ open: true, slots: 100, starts_at: new Date(Date.now() + 7 * 86_400_000).toISOString(), prize_on: true, prize_name: "iPhone 18 Pro (256 GB)", prize_paise: 16490000 });
    return g.__mrsStore;
  }
  const url = process.env["SUPABASE_URL"], key = process.env["SUPABASE_SERVICE_ROLE_KEY"];
  if (!url || !key) throw new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are not set");
  return (g.__mrsStore = supabaseStore(createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })));
}
