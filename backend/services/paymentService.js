/**
 * Payment gateway service — Razorpay, mock-first.
 *
 * When RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET are set the service talks to the
 * live Razorpay Orders API and verifies payment signatures. When they are left
 * empty it runs in MOCK mode: orders are simulated locally and every mock
 * payment is accepted, so the whole booking → pay → receipt flow works without
 * real credentials or real money.
 *
 * No external SDK is used — the Razorpay REST API is called directly with fetch
 * (same approach as the AI service).
 */
import crypto from "crypto";
import env from "../config/env.js";

/** True when real Razorpay credentials are configured. */
export function isPaymentLive() {
  return Boolean(env.razorpayKeyId && env.razorpayKeySecret);
}

/** Public key id for the frontend checkout widget (null in mock mode). */
export function getPublicKeyId() {
  return isPaymentLive() ? env.razorpayKeyId : null;
}

function mockOrderId() {
  return `order_mock_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Create a payment order for an amount (in rupees).
 * @param {{ amount:number, receipt?:string, notes?:object }} params
 * @returns {Promise<{orderId:string, amount:number, currency:string, receipt?:string, keyId:string|null, mode:"mock"|"live"}>}
 */
export async function createOrder({ amount, receipt, notes } = {}) {
  const amountPaise = Math.round((Number(amount) || 0) * 100);
  const currency = env.paymentCurrency;

  if (!isPaymentLive()) {
    return {
      orderId: mockOrderId(),
      amount: amountPaise,
      currency,
      receipt,
      keyId: null,
      mode: "mock",
    };
  }

  const auth = Buffer.from(`${env.razorpayKeyId}:${env.razorpayKeySecret}`).toString("base64");
  const res = await fetch(`${env.razorpayBaseUrl.replace(/\/$/, "")}/orders`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Basic ${auth}`,
    },
    body: JSON.stringify({ amount: amountPaise, currency, receipt, notes }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error?.description || `Razorpay order failed (${res.status})`);
  }

  return {
    orderId: data.id,
    amount: data.amount,
    currency: data.currency || currency,
    receipt,
    keyId: env.razorpayKeyId,
    mode: "live",
  };
}

/**
 * Verify a payment. In mock mode any payment is accepted; in live mode the
 * Razorpay HMAC-SHA256 signature (order_id|payment_id) must match.
 * @param {{ orderId:string, paymentId:string, signature:string }} params
 * @returns {boolean}
 */
export function verifySignature({ orderId, paymentId, signature } = {}) {
  if (!isPaymentLive()) return true; // mock — nothing to verify
  if (!orderId || !paymentId || !signature) return false;

  const expected = crypto
    .createHmac("sha256", env.razorpayKeySecret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");

  const a = Buffer.from(expected);
  const b = Buffer.from(String(signature));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export const paymentMode = () => (isPaymentLive() ? "live" : "mock");

export default { isPaymentLive, getPublicKeyId, createOrder, verifySignature, paymentMode };
