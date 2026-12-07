import Link from "next/link";
import { db, fmtDate } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { isActive } from "@/lib/profit";

export const dynamic = "force-dynamic";

export default async function Customers({ searchParams }) {
  requireAdmin();
  const q = (searchParams.q || "").trim().toLowerCase();
  const orders = await db.order.findMany({ orderBy: { createdAt: "desc" } });
  const map = new Map();
  for (const o of orders) {
    const c = map.get(o.mobile) || { mobile: o.mobile, name: o.name, orders: 0, spent: 0, last: o.createdAt };
    c.orders++;
    if (isActive(o.status)) c.spent += o.total;
    map.set(o.mobile, c); // prothom order = shobcheye notun, tai naam o latest
  }
  let list = [...map.values()].sort((a, b) => b.spent - a.spent);
  if (q) list = list.filter((c) => c.name.toLowerCase().includes(q) || c.mobile.includes(q));
  return (
    <>
      <h2 className="font-head text-2xl text-plum mb-3">Customers ({map.size})</h2>
      <form className="flex gap-2 mb-4">
        <input name="q" defaultValue={searchParams.q || ""} placeholder="Search name or mobile" className="flex-1 max-w-md border border-line rounded-md px-3 py-2 bg-white" />
        <button className="bg-plum text-white rounded-md px-4">Search</button>
        {q && <Link href="/admin/customers" className="underline self-center text-sm">Clear</Link>}
      </form>
      <div className="bg-white border border-line rounded-xl overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead><tr className="text-ink/60 border-b border-line"><th className="p-3">Customer</th><th className="p-3">Mobile</th><th className="p-3">Orders</th><th className="p-3">Total spent</th><th className="p-3">Last order</th></tr></thead>
          <tbody>
            {list.map((c) => (
              <tr key={c.mobile} className="border-b border-line last:border-0 hover:bg-blush/60">
                <td className="p-3"><Link href={`/admin/customers/${c.mobile}`} className="underline font-medium">{c.name}</Link></td>
                <td className="p-3">{c.mobile}</td><td className="p-3">{c.orders}</td>
                <td className="p-3 font-semibold">${c.spent.toLocaleString()}</td><td className="p-3 whitespace-nowrap">{fmtDate(c.last)}</td>
              </tr>
            ))}
            {list.length === 0 && <tr><td colSpan={5} className="p-6 text-center">No customers yet. They appear here after their first order.</td></tr>}
          </tbody>
        </table>
      </div>
      <p className="text-sm text-ink/60 mt-3">The customer list is built from orders, grouped by mobile number. Cancelled/Returned orders are not counted in Total spent.</p>
    </>
  );
}
