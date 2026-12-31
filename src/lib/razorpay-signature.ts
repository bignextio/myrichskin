// Razorpay signature checks and payload redaction. Pure functions using Web Crypto, so they run
// the same on the server and in unit tests. Secrets are passed in; nothing here reads them.
const enc = new TextEncoder();

export async function hmacHex(secret: string, message: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(message));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Constant-time comparison for equal-length strings. */
export function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** Checkout success: HMAC-SHA256 of "order_id|payment_id" with the key secret. */
export async function verifyPaymentSignature(input: {
  orderId: string;
  paymentId: string;
  signature: string;
  keySecret: string;
}) {
  if (!input.orderId || !input.paymentId || !input.signature || !input.keySecret) return false;
  const expected = await hmacHex(input.keySecret, `${input.orderId}|${input.paymentId}`);
  return safeEqual(expected, input.signature);
}

/** Webhook: HMAC-SHA256 of the raw request body with the webhook secret (X-Razorpay-Signature). */
export async function verifyWebhookSignature(input: {
  rawBody: string;
  signature: string;
  webhookSecret: string;
}) {
  if (!input.signature || !input.webhookSecret) return false;
  const expected = await hmacHex(input.webhookSecret, input.rawBody);
  return safeEqual(expected, input.signature);
}

// Contact and instrument details we don't need and shouldn't keep.
const redactedKeys = new Set([
  "email",
  "contact",
  "card",
  "card_id",
  "vpa",
  "upi",
  "bank_account",
  "token_id",
  "token",
  "acquirer_data",
  "customer_id",
  "billing_address",
  "shipping_address",
  "upi_transaction_id",
]);

/** Copy of a webhook payload with personal and payment-instrument fields removed. */
export function redactRazorpayPayload(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(redactRazorpayPayload);
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value))
      out[k] = redactedKeys.has(k) ? "[redacted]" : redactRazorpayPayload(v);
    return out;
  }
  return value;
}
