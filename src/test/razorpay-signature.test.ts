import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  redactRazorpayPayload,
  safeEqual,
  verifyPaymentSignature,
  verifyWebhookSignature,
} from "@/lib/razorpay-signature";

// Expected signatures are computed independently with Node's crypto, as Razorpay documents.
const keySecret = "test_key_secret";
const webhookSecret = "test_webhook_secret";
const sign = (secret: string, message: string) =>
  createHmac("sha256", secret).update(message).digest("hex");

describe("Razorpay checkout signature", () => {
  const orderId = "order_N1a2b3c4d5";
  const paymentId = "pay_Z9y8x7w6v5";
  const signature = sign(keySecret, `${orderId}|${paymentId}`);

  it("accepts the signature for order_id|payment_id", async () => {
    await expect(
      verifyPaymentSignature({ orderId, paymentId, signature, keySecret }),
    ).resolves.toBe(true);
  });
  it("rejects a tampered payment id, order id, secret or signature", async () => {
    await expect(
      verifyPaymentSignature({ orderId, paymentId: "pay_other", signature, keySecret }),
    ).resolves.toBe(false);
    await expect(
      verifyPaymentSignature({ orderId: "order_other", paymentId, signature, keySecret }),
    ).resolves.toBe(false);
    await expect(
      verifyPaymentSignature({ orderId, paymentId, signature, keySecret: "wrong" }),
    ).resolves.toBe(false);
    await expect(
      verifyPaymentSignature({
        orderId,
        paymentId,
        signature: signature.slice(0, -1) + "0",
        keySecret,
      }),
    ).resolves.toBe(false);
    await expect(
      verifyPaymentSignature({ orderId, paymentId, signature: "", keySecret }),
    ).resolves.toBe(false);
  });
});

describe("Razorpay webhook signature", () => {
  const body = JSON.stringify({
    event: "payment.captured",
    payload: { payment: { entity: { id: "pay_1", order_id: "order_1" } } },
  });

  it("accepts the X-Razorpay-Signature of the raw body", async () => {
    await expect(
      verifyWebhookSignature({
        rawBody: body,
        signature: sign(webhookSecret, body),
        webhookSecret,
      }),
    ).resolves.toBe(true);
  });
  it("rejects a re-serialised body, the key secret or a missing header", async () => {
    const reformatted = JSON.stringify(JSON.parse(body), null, 2);
    await expect(
      verifyWebhookSignature({
        rawBody: reformatted,
        signature: sign(webhookSecret, body),
        webhookSecret,
      }),
    ).resolves.toBe(false);
    await expect(
      verifyWebhookSignature({ rawBody: body, signature: sign(keySecret, body), webhookSecret }),
    ).resolves.toBe(false);
    await expect(
      verifyWebhookSignature({ rawBody: body, signature: "", webhookSecret }),
    ).resolves.toBe(false);
  });
});

describe("payload handling", () => {
  it("compares strings without short-circuiting on length", () => {
    expect(safeEqual("abc", "abc")).toBe(true);
    expect(safeEqual("abc", "abd")).toBe(false);
    expect(safeEqual("abc", "abcd")).toBe(false);
  });
  it("removes contact and payment-instrument details before storage", () => {
    const redacted = redactRazorpayPayload({
      event: "payment.captured",
      payload: {
        payment: {
          entity: {
            id: "pay_1",
            order_id: "order_1",
            method: "upi",
            email: "a@b.c",
            contact: "+919999999999",
            vpa: "a@upi",
            card: { last4: "1111" },
            notes: { registration_id: "r1" },
          },
        },
      },
    });
    expect(redacted).toEqual({
      event: "payment.captured",
      payload: {
        payment: {
          entity: {
            id: "pay_1",
            order_id: "order_1",
            method: "upi",
            email: "[redacted]",
            contact: "[redacted]",
            vpa: "[redacted]",
            card: "[redacted]",
            notes: { registration_id: "r1" },
          },
        },
      },
    });
  });
});
