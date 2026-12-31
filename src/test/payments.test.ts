import { expect, it } from "vitest";
import { capture } from "@/lib/payments.server";
import { memoryStore, type Lead } from "@/lib/store.server";

const setup = async () => {
  const db = memoryStore(), token = "a".repeat(48), now = new Date().toISOString();
  await db.addLead({ token, created_at: now, consent_at: now, profile: {} as Lead["profile"], source: {}, name: null, phone: null, email: null, checkout_at: null, paid_at: null, items: [], progress: {} });
  await db.addPayment({ order_id: "o1", token, created_at: now, amount_paise: 59800, items: ["plan", "guide"], status: "created", payment_id: null, captured_at: null });
  return { db, token };
};
it("unlocks once even when checkout and webhook both report the sale", async () => {
  const { db, token } = await setup();
  await capture("o1", "pay_1", db); const first = (await db.lead(token))!.paid_at; await capture("o1", "pay_1", db);
  expect(first).toBeTruthy(); expect((await db.lead(token))!.paid_at).toBe(first); expect((await db.lead(token))!.items).toEqual(["plan", "guide"]);
});
it("still unlocks after a failed first attempt, and ignores Axiom's orders", async () => {
  const { db, token } = await setup();
  await db.movePayment("o1", ["created"], { status: "failed" }); await capture("o1", "pay_2", db);
  expect((await db.lead(token))!.paid_at).toBeTruthy(); expect(await capture("order_from_axiom", "x", db)).toBeNull();
});
it("a refund isn't turned back into a sale by a late webhook", async () => {
  const { db } = await setup();
  await capture("o1", "p", db); await db.movePayment("o1", ["captured"], { status: "refunded" }); await capture("o1", "p", db);
  expect((await db.payment({ order_id: "o1" }))!.status).toBe("refunded");
});
