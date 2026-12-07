import { db, fmtDate } from "@/lib/db";
import { getCustomer } from "@/lib/customer-auth";
import { invoiceNo } from "@/lib/profit";
import { buildInvoicePdf } from "@/lib/invoice-pdf";
import { SHOP_NAME, PHONE, ADDRESS, EMAIL } from "@/lib/config";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(req, { params }) {
  const c = await getCustomer();
  if (!c) return new Response("Please login", { status: 401 });
  const order = await db.order.findFirst({ where: { id: Number(params.id) || 0, customerId: c.id }, include: { items: true } });
  if (!order) return new Response("Not found", { status: 404 });
  const no = invoiceNo(order);
  const pdf = await buildInvoicePdf({ shop: { name: SHOP_NAME, phone: PHONE, address: ADDRESS, email: EMAIL }, order, invoiceNo: no, dateText: fmtDate(order.createdAt) });
  return new Response(pdf, { headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${no}.pdf"` } });
}
