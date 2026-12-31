import type { PublicChallenge } from "./challenge";
import type { Store } from "./store.server";

/** Joining is possible while the challenge is open and hasn't started. */
export async function publicChallenge(db: Store, now = Date.now()): Promise<PublicChallenge | null> {
  const c = await db.challenge();
  if (!c?.open || Date.parse(c.starts_at) <= now) return null;
  return { slots: c.slots, taken: (await db.entries(c.id)).length, startsAt: c.starts_at, prize: c.prize_on && c.prize_name ? { name: c.prize_name, paise: c.prize_paise } : null };
}

/** For the rules page: still there after the start, while people are taking part. */
export async function rulesChallenge(db: Store): Promise<PublicChallenge | null> {
  const c = await db.challenge(), taken = c ? (await db.entries(c.id)).length : 0;
  if (!c || (!c.open && !taken)) return null;
  return { slots: c.slots, taken, startsAt: c.starts_at, prize: c.prize_on && c.prize_name ? { name: c.prize_name, paise: c.prize_paise } : null };
}

/** Gives a paying customer the lowest free slot. Null when closed, started or full. Safe to repeat. */
export async function claimSlot(db: Store, token: string, now = Date.now()): Promise<number | null> {
  for (let i = 0; i < 10; i++) {
    const mine = await db.entryOf(token);
    if (mine) return mine.slot;
    const c = await db.challenge();
    if (!c?.open || Date.parse(c.starts_at) <= now) return null;
    const used = new Set((await db.entries(c.id)).map((e) => e.slot));
    let slot = 1;
    while (used.has(slot)) slot++;
    if (slot > c.slots) return null;
    if (await db.addEntry({ challenge_id: c.id, slot, token, joined_at: new Date().toISOString(), entry: null, entered_at: null })) return slot;
  }
  throw new Error("slot busy");
}
