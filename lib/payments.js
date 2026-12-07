// Online payment helpers: Stripe (hosted Checkout) + PayPal (REST Orders v2).
// Sob amount database theke ney. Provider er response o verify kori, tarpor order paid kori.
import crypto from "crypto";
import { db } from "@/lib/db";
import { pushToMobile } from "@/lib/push";

export const ONLINE_METHODS = { "Card (Stripe)": "stripe", PayPal: "paypal" };

// Site er public URL. Production e SITE_URL=https://tomar-domain.com set korun.
export function siteUrl(req) {
  return (process.env.SITE_URL || new URL(req.url).origin).replace(/\/$/, "");
}

// Order paid mark kori. Ekbar paid hole dobara kono kaj hobe na (idempotent).
export async function markPaid(orderId, txnId) {
  const o = await db.order.findUnique({ where: { id: orderId } });
  if (!o || o.amountPaid >= o.total) return false;
  const msg = `Payment received. Thank you! (Order ${o.orderNo})`;
  await db.order.update({
    where: { id: o.id },
    data: { amountPaid: o.total, paymentRef: String(txnId).slice(0, 60), notifications: { create: [{ message: msg }] } },
  });
  pushToMobile(o.mobile, "Nova Mart", msg).catch(() => {});
  return true;
}

// ---------------- STRIPE ----------------
const STRIPE_KEY = () => {
  const k = process.env.STRIPE_SECRET_KEY || "";
  if (!k) throw new Error("STRIPE_SECRET_KEY is not set.");
  return k;
};

export async function stripeCreateSession(order, base) {
  const body = new URLSearchParams({
    mode: "payment",
    client_reference_id: order.orderNo,
    success_url: `${base}/api/payments/stripe/return?order=${order.orderNo}`,
    cancel_url: `${base}/account/orders/${order.id}?payment=cancelled`,
    "line_items[0][quantity]": "1",
    "line_items[0][price_data][currency]": "usd",
    "line_items[0][price_data][unit_amount]": String(order.total * 100),
    "line_items[0][price_data][product_data][name]": `Nova Mart order ${order.orderNo}`,
    "metadata[orderId]": String(order.id),
    "metadata[orderNo]": order.orderNo,
  });
  const r = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: { Authorization: `Bearer ${STRIPE_KEY()}`, "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error?.message || "Stripe could not start the payment.");
  return j; // { id, url }
}

export async function stripeGetSession(id) {
  const r = await fetch(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(id)}`, {
    headers: { Authorization: `Bearer ${STRIPE_KEY()}` },
  });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error?.message || "Stripe lookup failed.");
  return j;
}

// Stripe webhook signature check (Stripe-Signature header, HMAC-SHA256)
export function stripeVerifySignature(rawBody, header, secret) {
  if (!header || !secret) return false;
  const parts = Object.fromEntries(header.split(",").map((p) => p.split("=")));
  const t = parts.t, v1 = parts.v1;
  if (!t || !v1) return false;
  if (Math.abs(Date.now() / 1000 - Number(t)) > 300) return false; // 5 minute er purano hole reject
  const expected = crypto.createHmac("sha256", secret).update(`${t}.${rawBody}`).digest("hex");
  return expected.length === v1.length && crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(v1));
}

// ---------------- PAYPAL ----------------
const PP_BASE = () => (process.env.PAYPAL_ENV === "live" ? "https://api-m.paypal.com" : "https://api-m.sandbox.paypal.com");

async function paypalToken() {
  const id = process.env.PAYPAL_CLIENT_ID || "", secret = process.env.PAYPAL_CLIENT_SECRET || "";
  if (!id || !secret) throw new Error("PAYPAL_CLIENT_ID / PAYPAL_CLIENT_SECRET is not set.");
  const r = await fetch(`${PP_BASE()}/v1/oauth2/token`, {
    method: "POST",
    headers: { Authorization: "Basic " + Buffer.from(`${id}:${secret}`).toString("base64"), "Content-Type": "application/x-www-form-urlencoded" },
    body: "grant_type=client_credentials",
  });
  const j = await r.json();
  if (!r.ok) throw new Error("PayPal login failed. Check the PayPal keys.");
  return j.access_token;
}

export async function paypalCreateOrder(order, base) {
  const token = await paypalToken();
  const r = await fetch(`${PP_BASE()}/v2/checkout/orders`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "PayPal-Request-Id": `create-${order.orderNo}` },
    body: JSON.stringify({
      intent: "CAPTURE",
      purchase_units: [{
        reference_id: order.orderNo,
        custom_id: String(order.id),
        description: `Nova Mart order ${order.orderNo}`,
        amount: { currency_code: "USD", value: (order.total).toFixed(2) },
      }],
      application_context: {
        brand_name: "Nova Mart",
        user_action: "PAY_NOW",
        return_url: `${base}/api/payments/paypal/return?order=${order.orderNo}`,
        cancel_url: `${base}/account/orders/${order.id}?payment=cancelled`,
      },
    }),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(j.details?.[0]?.description || "PayPal could not start the payment.");
  const link = (j.links || []).find((l) => l.rel === "payer-action" || l.rel === "approve");
  if (!link) throw new Error("PayPal approval link not found.");
  return { id: j.id, url: link.href };
}

export async function paypalCapture(paypalOrderId) {
  const token = await paypalToken();
  const r = await fetch(`${PP_BASE()}/v2/checkout/orders/${encodeURIComponent(paypalOrderId)}/capture`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "PayPal-Request-Id": `capture-${paypalOrderId}` },
    body: "{}",
  });
  const j = await r.json();
  if (!r.ok) throw new Error(j.details?.[0]?.description || "PayPal capture failed.");
  return j;
}
