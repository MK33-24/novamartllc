import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCustomer } from "@/lib/customer-auth";
import { siteUrl, ONLINE_METHODS, stripeCreateSession, paypalCreateOrder } from "@/lib/payments";

export const dynamic = "force-dynamic";

// Customer "Pay now" / checkout er por payment page er URL banay
export async function POST(req) {
  const c = await getCustomer();
  if (!c) return NextResponse.json({ error: "Please login first." }, { status: 401 });
  let b;
  try { b = await req.json(); } catch { return NextResponse.json({ error: "Bad request." }, { status: 400 }); }
  const order = await db.order.findFirst({ where: { orderNo: String(b.orderNo || ""), customerId: c.id } });
  if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });
  if (["Cancelled", "Returned"].includes(order.status)) return NextResponse.json({ error: "This order is closed." }, { status: 400 });
  if (order.amountPaid >= order.total) return NextResponse.json({ error: "This order is already paid." }, { status: 400 });
  const provider = ONLINE_METHODS[order.payment];
  if (!provider) return NextResponse.json({ error: "This order is not an online payment order." }, { status: 400 });

  try {
    const base = siteUrl(req);
    if (provider === "stripe") {
      const s = await stripeCreateSession(order, base);
      await db.order.update({ where: { id: order.id }, data: { paymentRef: `stripe:${s.id}` } });
      return NextResponse.json({ url: s.url });
    }
    const p = await paypalCreateOrder(order, base);
    await db.order.update({ where: { id: order.id }, data: { paymentRef: `paypal:${p.id}` } });
    return NextResponse.json({ url: p.url });
  } catch (e) {
    return NextResponse.json({ error: e.message || "Payment could not start." }, { status: 500 });
  }
}
