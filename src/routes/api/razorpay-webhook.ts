import { createFileRoute } from "@tanstack/react-router";

type Entity = { id?: string; order_id?: string; amount?: number; amount_refunded?: number };
type Event = { event?: string; payload?: { payment?: { entity?: Entity }; order?: { entity?: { id?: string } } } };

/** Confirms sales even if the customer closes the browser. Safe when Razorpay repeats a delivery. */
export const Route = createFileRoute("/api/razorpay-webhook")({
  server: { handlers: { POST: async ({ request }) => {
    const webhookSecret = process.env["RAZORPAY_WEBHOOK_SECRET"];
    if (!webhookSecret) return new Response("Not configured", { status: 503 });
    const rawBody = await request.text();
    const { verifyWebhookSignature } = await import("@/lib/razorpay-signature");
    if (!(await verifyWebhookSignature({ rawBody, signature: request.headers.get("x-razorpay-signature") ?? "", webhookSecret })))
      return new Response("Invalid signature", { status: 400 });
    let e: Event;
    try { e = JSON.parse(rawBody) as Event; } catch { return new Response("Bad JSON", { status: 400 }); }
    const p = e.payload?.payment?.entity;
    const orderId = p?.order_id ?? e.payload?.order?.entity?.id;
    if (!orderId) return new Response("ok");
    try {
      const { store } = await import("@/lib/store.server");
      const { capture } = await import("@/lib/payments.server");
      if (e.event === "payment.captured" || e.event === "order.paid") await capture(orderId, p?.id ?? null);
      else if (e.event === "payment.failed") await store().movePayment(orderId, ["created"], { status: "failed" });
      else if (e.event === "refund.processed" && p?.amount && p.amount_refunded === p.amount) {
        const db = store(), pay = await db.payment({ order_id: orderId });
        await db.movePayment(orderId, ["captured"], { status: "refunded" });
        if (pay) await db.dropEntry(pay.token).catch(() => console.error("slot not released"));
      }
    } catch { console.error("webhook failed", e.event); return new Response("retry", { status: 500 }); }
    return new Response("ok");
  } } },
});
