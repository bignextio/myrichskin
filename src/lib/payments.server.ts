import type { OfferId } from "@/config/site";
import { claimSlot } from "./challenge.server";
import { store, type Store } from "./store.server";
import { sendPurchase } from "./meta.server";

export function razorpayKeys() {
  const keyId = process.env["RAZORPAY_KEY_ID"], keySecret = process.env["RAZORPAY_KEY_SECRET"];
  if (!keyId || !keySecret) throw new Error("Payments aren't set up yet. Please try again later.");
  return { keyId, keySecret };
}

/** Amounts always come from the server. Notes hold no personal or skin details. */
export async function createRazorpayOrder(amount: number, items: OfferId[]) {
  const { keyId, keySecret } = razorpayKeys();
  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: { Authorization: `Basic ${btoa(`${keyId}:${keySecret}`)}`, "Content-Type": "application/json" },
    body: JSON.stringify({ amount, currency: "INR", notes: { app: "myrichskin", items: items.join(",") } }),
  });
  if (!res.ok) { console.error(`Razorpay order failed [${res.status}]`); throw new Error("We couldn't start the payment. Please try again."); }
  return ((await res.json()) as { id: string }).id;
}

/**
 * Unlocks the plan for a captured order. Checkout and webhook may both call this, in any order and
 * more than once: the unlock is repeated safely, the Meta event is sent only on the first capture.
 */
export async function capture(orderId: string, paymentId: string | null, db: Store = store()) {
  const pay = await db.payment({ order_id: orderId });
  if (!pay) return null; // an order from another app on the same Razorpay account
  if (pay.status === "refunded") return pay;
  const at = new Date().toISOString();
  const first = await db.movePayment(orderId, ["created", "failed"], { status: "captured", captured_at: at, ...(paymentId ? { payment_id: paymentId } : {}) });
  const lead = await db.lead(pay.token);
  if (lead) {
    await db.patchLead(pay.token, { paid_at: lead.paid_at ?? at, items: [...new Set([...lead.items, ...pay.items])] });
    // A slot problem must never block a paid plan; the webhook or checkout, whichever comes second, tries again.
    try { await claimSlot(db, pay.token); } catch { console.error("challenge slot failed"); }
    if (first) await sendPurchase(lead, pay);
  }
  return pay;
}
