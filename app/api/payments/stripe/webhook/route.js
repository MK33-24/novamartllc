import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { markPaid, stripeVerifySignature } from "@/lib/payments";

export const dynamic = "force-dynamic";

// Stripe Dashboard e ei URL: https://tomar-domain.com/api/payments/stripe/webhook
// event: checkout.session.completed. Customer browser band korleo ei webhook order paid kore.
export async function POST(req) {
  const raw = await req.text();
  if (!stripeVerifySignature(raw, req.headers.get("stripe-signature"), process.env.STRIPE_WEBHOOK_SECRET || "")) {
    return NextResponse.json({ error: "Bad signature" }, { status: 400 });
  }
  const evt = JSON.parse(raw);
  if (evt.type === "checkout.session.completed") {
    const s = evt.data.object;
    const order = await db.order.findUnique({ where: { orderNo: s.client_reference_id || "" } });
    if (order && s.payment_status === "paid" && s.amount_total === order.total * 100 && order.paymentRef.endsWith(s.id)) {
      await markPaid(order.id, s.payment_intent || s.id);
    }
  }
  return NextResponse.json({ received: true });
}
