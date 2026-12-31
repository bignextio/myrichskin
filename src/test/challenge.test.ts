import { expect, it } from "vitest";
import { canEnter, challengeDay, fullDays, startDay } from "@/lib/challenge";
import { claimSlot, publicChallenge } from "@/lib/challenge.server";
import { memoryStore } from "@/lib/store.server";

const base = { open: true, slots: 3, starts_at: new Date(Date.now() + 86_400_000).toISOString(), prize_on: false, prize_name: "Phone", prize_paise: 100 };
const tok = (n: number) => String(n).padStart(48, "0");
it("never gives out more slots than there are, even when many pay at once", async () => {
  const db = memoryStore(); await db.saveChallenge(base);
  const got = await Promise.all(Array.from({ length: 12 }, (_, i) => claimSlot(db, tok(i))));
  expect(got.filter(Boolean).sort()).toEqual([1, 2, 3]); expect((await publicChallenge(db))!.taken).toBe(3);
  const mine = got.findIndex((x) => x === 2); expect(await claimSlot(db, tok(mine))).toBe(2);
  await db.dropEntry(tok(mine)); expect(await claimSlot(db, tok(99))).toBe(2);
});
it("shows only real joins, with no names or tokens", async () => {
  const db = memoryStore(); await db.saveChallenge(base); expect((await publicChallenge(db))!.joins).toEqual([]);
  await claimSlot(db, tok(7)); const c = (await publicChallenge(db))!;
  expect(c.joins).toHaveLength(1); expect(Date.now() - Date.parse(c.joins[0]!)).toBeLessThan(5000); expect(JSON.stringify(c)).not.toContain(tok(7));
  expect((await publicChallenge(db, Date.now() - 1))!.taken).toBe(1);
});
it("closes at the start time and hides an unapproved prize", async () => {
  const db = memoryStore(); expect(await publicChallenge(db)).toBeNull();
  await db.saveChallenge(base); expect((await publicChallenge(db))!.prize).toBeNull();
  await db.saveChallenge({ ...base, id: 1, prize_on: true }); expect((await publicChallenge(db))!.prize!.name).toBe("Phone");
  const late = Date.parse(base.starts_at) + 1; expect(await claimSlot(db, tok(1), late)).toBeNull(); expect(await publicChallenge(db, late)).toBeNull();
  await db.saveChallenge({ ...base, id: 1, open: false }); expect(await claimSlot(db, tok(1))).toBeNull();
});
it("keeps old entrants on their own challenge when a new one is made", async () => {
  const db = memoryStore(); await db.saveChallenge(base); await claimSlot(db, tok(1));
  await db.saveChallenge({ ...base, slots: 50 }); expect((await publicChallenge(db))!.taken).toBe(0); expect((await db.entryOf(tok(1)))!.challenge.slots).toBe(3);
});
it("counts days in India time and opens entries on day 28", () => {
  expect(startDay("2027-01-10T19:00:00Z")).toBe("2027-01-11");
  expect(challengeDay("2027-01-11", "2027-01-11")).toBe(1); expect(challengeDay("2027-01-11", "2027-01-09")).toBe(-1);
  expect([27, 28, 33, 34].map(canEnter)).toEqual([false, true, true, false]);
  expect(fullDays({ "1": ["am", "pm"], "2": ["am"], "31": ["am", "pm"] })).toBe(1);
});
