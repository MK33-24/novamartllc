import { isAdmin } from "@/lib/auth";
import { fmtDate } from "@/lib/db";
import { ordersInRange } from "@/lib/reports";
import { calc } from "@/lib/profit";

export const dynamic = "force-dynamic";
const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;

export async function GET(req) {
  if (!isAdmin()) return new Response("Unauthorized", { status: 401 });
  const range = new URL(req.url).searchParams.get("range") || "30";
  const orders = await ordersInRange(range);
  const rows = [["Order No", "Date", "Customer", "Mobile", "Address", "Payment", "Status", "Items", "Selling price", "Discount", "Total (Tk)", "Product cost", "Courier", "Packaging", "Other", "Net profit"]];
  for (const o of orders) { const c = calc(o); rows.push([o.orderNo, fmtDate(o.createdAt), o.name, o.mobile, o.address, o.payment, o.status, o.items.map((i) => `${i.name} (${i.size}/${i.color}) x${i.qty}`).join("; "), c.gross, o.discount, o.total, c.cost, c.courier, c.packaging, c.other, c.profit]); }
  const csv = "\uFEFF" + rows.map((r) => r.map(esc).join(",")).join("\r\n");
  return new Response(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="orders-${range}.csv"` } });
}
