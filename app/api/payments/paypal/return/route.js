import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { siteUrl, paypalCapture, markPaid } from "@/lib/payments";

export const dynamic = "force-dynamic";

// PayPal approve er por customer ekhane ase. Ekhon payment capture kori ar amount verify kori.
export async function GET(req) {
  const base = siteUrl(req);
  const url = new URL(req.url);
  const orderNo = url.searchParams.get("order") || "";
  const token = url.searchParams.get("token") || "";
  const order = await db.order.findUnique({ where: { orderNo } });
  if (!order) return NextResponse.redirect(`${base}/account`);
  const back = (state) => NextResponse.redirect(`${base}/account/orders/${order.id}?payment=${state}`);
  if (order.amountPaid >= order.total) return back("success");
  if (!token || order.paymentRef !== `paypal:${token}`) return NextResponse.redirect(`${base}/account`);
  try {
    const j = await paypalCapture(token);
    const cap = j.purchase_units?.[0]?.payments?.captures?.[0];
    const ok = j.status === "COMPLETED" && cap?.status === "COMPLETED" && cap.amount?.currency_code === "USD" &&
      cap.amount.value === order.total.toFixed(2) && j.purchase_units[0].custom_id === String(order.id);
    if (ok) await markPaid(order.id, cap.id);
    return back(ok ? "success" : "pending");
  } catch {
    // Refresh korle 2nd capture error dey: age theke paid thakle success dekhai
    const fresh = await db.order.findUnique({ where: { id: order.id } });
    return back(fresh.amountPaid >= fresh.total ? "success" : "pending");
  }
}
