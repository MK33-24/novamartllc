import Link from "next/link";
import { db, fmtDate } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { LOW_STOCK, STATUS_BADGE } from "@/lib/constants";
import { calc, isActive } from "@/lib/profit";

export const dynamic = "force-dynamic";

export default async function Dashboard() {
  requireAdmin();
  const [orders, products] = await Promise.all([db.order.findMany({ orderBy: { createdAt: "desc" }, include: { items: true } }), db.product.findMany({ orderBy: { stock: "asc" } })]);
  const valid = orders.filter((o) => isActive(o.status));
  const profit = orders.reduce((s, o) => s + calc(o).profit, 0);
  const revenue = valid.reduce((s, o) => s + o.total, 0);
  const customers = new Set(orders.map((o) => o.mobile)).size;
  const low = products.filter((p) => p.stock <= LOW_STOCK);
  const stats = [
    ["Total orders", orders.length, "/admin/orders"], ["Pending orders", orders.filter((o) => o.status === "Pending").length, "/admin/orders?status=Pending"],
    ["Revenue (Tk)", revenue.toLocaleString(), "/admin/reports"], ["Net profit (Tk)", profit.toLocaleString(), "/admin/reports"], ["Customers", customers, "/admin/customers"],
    ["Products", products.length, "/admin/products"], ["Low / out of stock", low.length, "/admin/inventory?filter=low"],
  ];
  return (
    <>
      <h2 className="font-head text-2xl text-plum mb-3">Dashboard</h2>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {stats.map(([l, v, h]) => <Link key={l} href={h} className="bg-white border border-line rounded-xl p-4 hover:border-plum"><p className="text-sm text-ink/70">{l}</p><p className="text-2xl font-semibold text-plum">{v}</p></Link>)}
      </div>
      <div className="grid gap-6 lg:grid-cols-2 mt-8">
        <section>
          <div className="flex justify-between items-end mb-2"><h3 className="font-head text-xl text-plum">Recent orders</h3><Link href="/admin/orders" className="underline text-sm">All orders</Link></div>
          <div className="bg-white border border-line rounded-xl divide-y divide-line">
            {orders.length === 0 && <p className="p-6 text-center">No orders yet.</p>}
            {orders.slice(0, 8).map((o) => (
              <Link key={o.id} href={`/admin/orders/${o.id}`} className="p-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm hover:bg-blush/60">
                <b>{o.orderNo}</b><span>{o.name}</span><span className="ml-auto font-semibold">${o.total.toLocaleString()}</span>
                <span className={`text-xs px-2 py-1 rounded-full ${STATUS_BADGE[o.status]}`}>{o.status}</span>
              </Link>
            ))}
          </div>
        </section>
        <section>
          <div className="flex justify-between items-end mb-2"><h3 className="font-head text-xl text-plum">Low stock</h3><Link href="/admin/inventory" className="underline text-sm">Inventory</Link></div>
          <div className="bg-white border border-line rounded-xl divide-y divide-line">
            {low.length === 0 && <p className="p-6 text-center">All products are well stocked.</p>}
            {low.slice(0, 8).map((p) => (
              <div key={p.id} className="p-3 flex items-center gap-4 text-sm">
                <span>{p.name}</span><span className="text-ink/60">{p.category}</span>
                <span className={`ml-auto text-xs px-2 py-1 rounded-full ${p.stock === 0 ? "bg-red-100 text-red-900" : "bg-amber-100 text-amber-900"}`}>{p.stock === 0 ? "Out of stock" : `${p.stock} left`}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
