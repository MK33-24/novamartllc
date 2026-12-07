import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { storeDay } from "@/lib/db";
import { RANGES, ordersInRange } from "@/lib/reports";
import { calc } from "@/lib/profit";

export const dynamic = "force-dynamic";
const Box = ({ l, v }) => <div className="bg-white border border-line rounded-xl p-4"><p className="text-sm text-ink/70">{l}</p><p className="text-xl font-semibold text-plum">{v}</p></div>;
const Card = ({ title, children }) => <section className="bg-white border border-line rounded-xl p-4 overflow-x-auto"><h3 className="font-head text-xl text-plum mb-3">{title}</h3>{children}</section>;

export default async function Reports({ searchParams }) {
  requireAdmin();
  const key = RANGES.some((r) => r[0] === searchParams.range) ? searchParams.range : "30";
  const [orders, products] = await Promise.all([ordersInRange(key), db.product.findMany()]);
  const valid = orders.filter((o) => calc(o).active);
  const revenue = valid.reduce((s, o) => s + o.total, 0);
  const sum = (k) => orders.reduce((s, o) => s + calc(o)[k], 0);
  const profit = sum("profit"), cogs = sum("cost"), expenses = sum("expenses");
  const margin = revenue ? Math.round((profit / revenue) * 100) : 0;
  const catOf = new Map(products.map((p) => [p.id, p.category]));

  const byDay = new Map();
  for (const o of orders) { const c = calc(o); const d = storeDay(o.createdAt); const x = byDay.get(d) || { orders: 0, revenue: 0, profit: 0 }; if (c.active) { x.orders++; x.revenue += o.total; } x.profit += c.profit; byDay.set(d, x); }
  const days = [...byDay.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1));
  const maxDay = Math.max(1, ...days.map(([, x]) => x.revenue));

  const byProd = new Map(), byCat = new Map(), byPay = new Map(), byStatus = new Map();
  for (const o of orders) byStatus.set(o.status, (byStatus.get(o.status) || 0) + 1);
  for (const o of valid) {
    byPay.set(o.payment, (byPay.get(o.payment) || 0) + o.total);
    for (const i of o.items) {
      const k = i.name; const x = byProd.get(k) || { qty: 0, revenue: 0, gp: 0 }; x.qty += i.qty; x.revenue += i.qty * i.price; x.gp += i.qty * (i.price - (i.cost || 0)); byProd.set(k, x);
      const c = catOf.get(i.productId) || "Other"; byCat.set(c, (byCat.get(c) || 0) + i.qty * i.price);
    }
  }
  const top = [...byProd.entries()].sort((a, b) => b[1].qty - a[1].qty).slice(0, 10);
  const cats = [...byCat.entries()].sort((a, b) => b[1] - a[1]);
  const tab = (on) => `px-3 py-1.5 rounded-full border text-sm ${on ? "bg-plum text-white border-plum" : "border-line bg-white"}`;

  return (
    <>
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <h2 className="font-head text-2xl text-plum mr-3">Reports</h2>
        {RANGES.map(([k, l]) => <Link key={k} href={`/admin/reports?range=${k}`} className={tab(key === k)}>{l}</Link>)}
        <a href={`/admin/reports/export?range=${key}`} className="ml-auto bg-plum text-white rounded-md px-4 py-2 text-sm">Download CSV (Excel)</a>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-8 gap-3">
        <Box l="Revenue (Tk)" v={revenue.toLocaleString()} /><Box l="Product cost (Tk)" v={cogs.toLocaleString()} />
        <Box l="Courier+packing+other (Tk)" v={expenses.toLocaleString()} /><Box l="Net profit (Tk)" v={profit.toLocaleString()} />
        <Box l="Profit margin" v={`${margin}%`} /><Box l="Orders (cancel/return bade)" v={valid.length} />
        <Box l="Delivered" v={byStatus.get("Delivered") || 0} /><Box l="Cancelled / Returned" v={`${byStatus.get("Cancelled") || 0} / ${byStatus.get("Returned") || 0}`} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2 mt-6">
        <Card title="Sales by day">
          {days.length === 0 ? <p>No sales in this period.</p> : (
            <table className="w-full text-sm"><thead><tr className="text-left text-ink/60"><th className="pr-3">Date</th><th className="pr-3">Orders</th><th className="pr-3">Revenue</th><th>Profit</th></tr></thead>
              <tbody>{days.slice(0, 31).map(([d, x]) => (
                <tr key={d} className="border-t border-line"><td className="pr-3 py-1 whitespace-nowrap">{d}</td><td className="pr-3">{x.orders}</td>
                  <td className="min-w-[160px]"><div className="flex items-center gap-2"><div className="h-2 bg-rose rounded" style={{ width: `${Math.max(3, (x.revenue / maxDay) * 100)}%` }} /><span className="whitespace-nowrap">${x.revenue.toLocaleString()}</span></div></td><td className={`whitespace-nowrap ${x.profit < 0 ? "text-red-700" : "text-green-800"}`}>{x.profit < 0 ? "- " : ""}${Math.abs(x.profit).toLocaleString()}</td></tr>
              ))}</tbody></table>
          )}
        </Card>
        <Card title="Best-selling products">
          {top.length === 0 ? <p>No sales.</p> : (
            <table className="w-full text-sm"><thead><tr className="text-left text-ink/60"><th className="pr-3">Product</th><th className="pr-3">Sold</th><th className="pr-3">Revenue</th><th>Profit*</th></tr></thead>
              <tbody>{top.map(([n, x]) => <tr key={n} className="border-t border-line"><td className="pr-3 py-1">{n}</td><td className="pr-3">{x.qty}</td><td className="pr-3">${x.revenue.toLocaleString()}</td><td>${x.gp.toLocaleString()}</td></tr>)}</tbody></table>
          )}
        </Card>
        <Card title="Sales by category">
          {cats.length === 0 ? <p>No sales.</p> : <table className="w-full text-sm"><tbody>{cats.map(([c, v]) => <tr key={c} className="border-t border-line first:border-0"><td className="py-1">{c}</td><td className="text-right">${v.toLocaleString()}</td></tr>)}</tbody></table>}
        </Card>
        <Card title="Payment method">
          {byPay.size === 0 ? <p>No sales.</p> : <table className="w-full text-sm"><tbody>{[...byPay.entries()].map(([c, v]) => <tr key={c} className="border-t border-line first:border-0"><td className="py-1">{c}</td><td className="text-right">${v.toLocaleString()}</td></tr>)}</tbody></table>}
        </Card>
      </div>
      <p className="text-sm text-ink/60 mt-4">For stock, see the <Link href="/admin/inventory" className="underline">Inventory</Link> page. Revenue excludes Cancelled/Returned orders. Net profit = Revenue - product cost - courier - packaging - other expenses. *Product profit = selling price - cost (discount and expenses not included).</p>
    </>
  );
}
