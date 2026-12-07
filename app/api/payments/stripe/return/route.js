import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { siteUrl, stripeGetSession, markPaid } from "@/lib/payments";

export const dynamic = "force-dynamic";

// Stripe payment er por customer ei page e ase. Stripe theke nijer check kori, browser er kotha bishash kori na.
export async function GET(req) {
  const base = siteUrl(req);
  const orderNo = new URL(req.url).searchParams.get("order") || "";
  const order = await db.order.findUnique({ where: { orderNo } });
  if (!order) return NextResponse.redirect(`${base}/account`);
  if (order.amountPaid >= order.total) return NextResponse.redirect(`${base}/account/orders/${order.id}?payment=success`);
  if (!order.paymentRef.startsWith("stripe:")) return NextResponse.redirect(`${base}/account`);
  try {
    const s = await stripeGetSession(order.paymentRef.slice(7));
    const ok = s.payment_status === "paid" && s.client_reference_id === orderNo && s.amount_total === order.total * 100;
    if (ok) await markPaid(order.id, s.payment_intent || s.id);
    return NextResponse.redirect(`${base}/account/orders/${order.id}?payment=${ok ? "success" : "pending"}`);
  } catch {
    return NextResponse.redirect(`${base}/account/orders/${order.id}?payment=pending`);
  }
}
