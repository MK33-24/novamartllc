import Link from "next/link";
import { db, fmtDate } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { STATUSES, STATUS_BADGE } from "@/lib/constants";
import { calc } from "@/lib/profit";

export const dynamic = "force-dynamic";

export default async function Orders({ searchParams }) {
  requireAdmin();
  const q = (searchParams.q || "").trim();
  const status = STATUSES.includes(searchParams.status) ? searchParams.status : "";
  const where = {};
  if (status) where.status = status;
  if (q) where.OR = [{ orderNo: { contains: q, mode: "insensitive" } }, { name: { contains: q, mode: "insensitive" } }, { mobile: { contains: q } }];
  const [orders, counts] = await Promise.all([
    db.order.findMany({ where, orderBy: { createdAt: "desc" }, take: 300, include: { items: true } }),
    db.order.groupBy({ by: ["status"], _count: true }),
  ]);
  const cnt = Object.fromEntries(counts.map((c) => [c.status, c._count]));
  const all = counts.reduce((s, c) => s + c._count, 0);
  const tab = (on) => `px-3 py-1.5 rounded-full border text-sm ${on ? "bg-plum text-white border-plum" : "border-line bg-white"}`;
  const href = (s) => `/admin/orders?${new URLSearchParams({ ...(s ? { status: s } : {}), ...(q ? { q } : {}) })}`;
  return (
    <>
      <h2 className="font-head text-2xl text-plum mb-3">Orders</h2>
      <form className="flex gap-2 mb-3">
        <input name="q" defaultValue={q} placeholder="Search: order no, name or mobile" className="flex-1 max-w-md border border-line rounded-md px-3 py-2 bg-white" />
        {status && <input type="hidden" name="status" value={status} />}
        <button className="bg-plum text-white rounded-md px-4">Search</button>
        {(q || status) && <Link href="/admin/orders" className="underline self-center text-sm">Clear</Link>}
      </form>
      <div className="flex flex-wrap gap-2 mb-4">
        <Link href={href("")} className={tab(!status)}>All ({all})</Link>
        {STATUSES.map((s) => <Link key={s} href={href(s)} className={tab(status === s)}>{s} ({cnt[s] || 0})</Link>)}
      </div>
      {orders.length === 0 && <p className="py-10 text-center bg-white border border-line rounded-xl">No orders here.</p>}
      {orders.length > 0 && (
        <div className="bg-white border border-line rounded-xl overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead><tr className="text-ink/60 border-b border-line"><th className="p-3">Order</th><th className="p-3">Date</th><th className="p-3">Customer</th><th className="p-3">Items</th><th className="p-3">Payment</th><th className="p-3">Total</th><th className="p-3">Profit</th><th className="p-3">Status</th></tr></thead>
            <tbody>{orders.map((o) => (
              <tr key={o.id} className="border-b border-line last:border-0 hover:bg-blush/60">
                <td className="p-3"><Link href={`/admin/orders/${o.id}`} className="font-semibold underline">{o.orderNo}</Link></td>
                <td className="p-3 whitespace-nowrap">{fmtDate(o.createdAt)}</td>
                <td className="p-3">{o.name}<br /><span className="text-ink/60">{o.mobile}</span></td>
                <td className="p-3">{o.items.reduce((s, i) => s + i.qty, 0)}</td>
                <td className="p-3">{o.payment}</td>
                <td className="p-3 font-semibold whitespace-nowrap">${o.total.toLocaleString()}</td>
                <td className={`p-3 whitespace-nowrap ${calc(o).profit < 0 ? "text-red-700" : "text-green-800"}`}>{calc(o).profit < 0 ? "- " : ""}${Math.abs(calc(o).profit).toLocaleString()}</td>
                <td className="p-3"><span className={`text-xs px-2 py-1 rounded-full ${STATUS_BADGE[o.status]}`}>{o.status}</span></td>
              </tr>))}
            </tbody>
          </table>
        </div>
      )}
      {orders.length === 300 && <p className="text-sm text-ink/60 mt-2">Showing only the latest 300 orders. Use search to find the rest.</p>}
    </>
  );
}
