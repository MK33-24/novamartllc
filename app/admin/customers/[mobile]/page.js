import Link from "next/link";
import { notFound } from "next/navigation";
import { db, fmtDate } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { isActive } from "@/lib/profit";
import { STATUS_BADGE } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function Customer({ params }) {
  requireAdmin();
  const orders = await db.order.findMany({ where: { mobile: decodeURIComponent(params.mobile) }, orderBy: { createdAt: "desc" }, include: { items: true } });
  if (!orders.length) notFound();
  const valid = orders.filter((o) => isActive(o.status));
  const spent = valid.reduce((s, o) => s + o.total, 0);
  const addresses = [...new Set(orders.map((o) => o.address))];
  const stats = [["Orders", orders.length], ["Total spent (Tk)", spent.toLocaleString()], ["Avg order (Tk)", valid.length ? Math.round(spent / valid.length).toLocaleString() : 0], ["First order", fmtDate(orders[orders.length - 1].createdAt).split(",")[0]]];
  return (
    <>
      <Link href="/admin/customers" className="underline text-sm">Back to customers</Link>
      <h2 className="font-head text-2xl text-plum my-3">{orders[0].name} <span className="text-base text-ink/60 font-body">{orders[0].mobile}</span></h2>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {stats.map(([l, v]) => <div key={l} className="bg-white border border-line rounded-xl p-4"><p className="text-sm text-ink/70">{l}</p><p className="text-xl font-semibold text-plum">{v}</p></div>)}
      </div>
      <p className="mt-4 text-sm"><b>Address:</b> {addresses.join(" | ")}</p>
      <h3 className="font-head text-xl text-plum mt-6 mb-2">Order history</h3>
      <div className="bg-white border border-line rounded-xl divide-y divide-line">
        {orders.map((o) => (
          <Link key={o.id} href={`/admin/orders/${o.id}`} className="p-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm hover:bg-blush/60">
            <b>{o.orderNo}</b><span>{fmtDate(o.createdAt)}</span>
            <span className="text-ink/60">{o.items.map((i) => `${i.name} x${i.qty}`).join(", ")}</span>
            <span className="ml-auto font-semibold">${o.total.toLocaleString()}</span>
            <span className={`text-xs px-2 py-1 rounded-full ${STATUS_BADGE[o.status]}`}>{o.status}</span>
          </Link>
        ))}
      </div>
    </>
  );
}
