// Meta Conversions API: sends the sale only. Never add quiz answers, skin type or the plan link here.
import type { Lead, Payment } from "./store.server";

async function sha256(v: string) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(v));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function sendPurchase(lead: Lead, pay: Payment) {
  const pixel = process.env["VITE_META_PIXEL_ID"] || process.env["META_PIXEL_ID"], token = process.env["META_CAPI_TOKEN"];
  if (!pixel || !token) return;
  const s = lead.source;
  try {
    const res = await fetch(`https://graph.facebook.com/${process.env["META_GRAPH_VERSION"] || "v23.0"}/${pixel}/events`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(5000),
      body: JSON.stringify({ data: [{
        event_name: "Purchase", event_time: Math.floor(Date.now() / 1000), event_id: pay.order_id, action_source: "website",
        user_data: {
          ...(lead.phone ? { ph: [await sha256(`91${lead.phone}`)] } : {}),
          ...(lead.email ? { em: [await sha256(lead.email.trim().toLowerCase())] } : {}),
          ...(s["fbp"] ? { fbp: s["fbp"] } : {}), ...(s["fbc"] ? { fbc: s["fbc"] } : {}), ...(s["ua"] ? { client_user_agent: s["ua"] } : {}),
        },
        custom_data: { currency: "INR", value: pay.amount_paise / 100 },
      }] }),
    });
    if (!res.ok) console.error("Meta event failed", res.status);
  } catch { console.error("Meta event failed"); } // never block a customer's plan on tracking
}
