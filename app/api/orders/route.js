import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { PAYMENTS } from "@/lib/constants";
import { DISTRICTS } from "@/lib/districts";
import { pushToMobile } from "@/lib/push";
import { DELIVERY_FLAT } from "@/lib/delivery";
import { getCustomer, fullAddress } from "@/lib/customer-auth";

const bad = (error) => NextResponse.json({ error }, { status: 400 });

export async function POST(req) {
  let b;
  try { b = await req.json(); } catch { return bad("Bad request."); }
  const customer = await getCustomer();
  if (!customer) return NextResponse.json({ error: "Please login or register first to place an order." }, { status: 401 });
  const name = String(b.name || customer.name).trim().slice(0, 100);
  const address = String(b.address || fullAddress(customer)).trim().slice(0, 300);
  const mobile = customer.mobile; // order sobsomoy account er number e jabe
  const payment = PAYMENTS.includes(b.pay) ? b.pay : "Cash on Delivery";
  if (!name || !address) return bad("Enter your name and full address.");
  const items = Array.isArray(b.items) ? b.items.slice(0, 30) : [];
  if (!items.length) return bad("Your cart is empty.");

  // Price database theke ney, browser theke noy (security)
  const rows = await db.product.findMany({ where: { id: { in: items.map((i) => Number(i.id) || 0) }, active: true } });
  const map = new Map(rows.map((p) => [p.id, p]));
  const lines = [];
  for (const i of items) {
    const p = map.get(Number(i.id));
    if (!p) return bad("A product in your cart is no longer available.");
    lines.push({ productId: p.id, name: p.name, price: p.price, qty: Math.min(20, Math.max(1, parseInt(i.qty) || 1)), size: String(i.size || "").slice(0, 10), color: String(i.color || "").slice(0, 20) });
  }
  const total = lines.reduce((s, l) => s + l.price * l.qty, 0);
  const district = String(b.district || customer.district || "");
  if (!DISTRICTS.includes(district)) return bad("Select your state.");
  // Sob product free delivery hole 0, na hole district onujayi charge (server e hisab, browser e na)
  const fee = lines.every((l) => map.get(l.productId)?.freeDelivery) ? 0 : DELIVERY_FLAT;
  const orderNo = "ORD" + Math.floor(100000 + Math.random() * 900000);

  // Stock ache kina check kori (stock kombe Admin Confirm korle). Cost price order er shathe save thake.
  try {
    await db.$transaction(async (tx) => {
      const need = new Map();
      for (const l of lines) need.set(l.productId, (need.get(l.productId) || 0) + l.qty);
      for (const [pid, q] of need) {
        const p = await tx.product.findUnique({ where: { id: pid } });
        if (!p || p.stock < q) throw new Error(p && p.stock > 0 ? `Sorry, only ${p.stock} left of "${p.name}". Please reduce the quantity.` : `Sorry, "${p?.name || "A product"}" is out of stock.`);
      }
      for (const l of lines) l.cost = map.get(l.productId).costPrice;
      await tx.order.create({ data: { orderNo, name, mobile, address, payment, total: total + fee, deliveryFee: fee, paymentRef: "", stockDeducted: false, customerId: customer.id, items: { create: lines },
        logs: { create: [{ status: "Pending" }] }, notifications: { create: [{ message: `Your order has been placed successfully. (Order ${orderNo})` }] } } });
    });
  } catch (e) { return bad(e.message || "Could not place the order."); }
  pushToMobile(mobile, "Nova Mart", `Your order has been placed successfully. (Order ${orderNo})`).catch(() => {});
  return NextResponse.json({ orderNo });
}
