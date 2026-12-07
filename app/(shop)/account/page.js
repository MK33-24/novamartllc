import Link from "next/link";
import { db, fmtDate } from "@/lib/db";
import { getCustomer } from "@/lib/customer-auth";
import { redirect } from "next/navigation";
import { STATUS_BADGE, STATUS_MESSAGE } from "@/lib/constants";
import AuthPanel from "@/components/AuthPanel";
import { Visual } from "@/components/ProductCard";

export const dynamic = "force-dynamic";

export default async function MyOrders({ searchParams }) {
  const c = await getCustomer();
  if (!c) return <AuthPanel mode={searchParams.mode} error={searchParams.error} next={searchParams.next || "/account"} />;
  if (/^\/(?!\/)/.test(searchParams.next || "") && searchParams.next !== "/account") redirect(searchParams.next);

  const orders = await db.order.findMany({ where: { customerId: c.id }, orderBy: { createdAt: "desc" }, include: { items: true } });
  const ids = [...new Set(orders.flatMap((o) => o.items.map((i) => i.productId).filter(Boolean)))];
  const prods = await db.product.findMany({ where: { id: { in: ids } }, select: { id: true, image: true, hue: true } });
  const pm = new Map(prods.map((p) => [p.id, p]));

  return (
    <>
      <h2 className="font-head text-2xl text-plum mb-3">My Orders ({orders.length})</h2>
      {orders.length === 0 && (
        <div className="border border-line rounded-xl p-10 text-center"><p>You have not placed any orders yet.</p><Link href="/" className="inline-block mt-4 bg-plum text-white rounded-md px-6 py-3">Go to shop</Link></div>
      )}
      <div className="space-y-4">
        {orders.map((o) => (
          <article key={o.id} className="border border-line rounded-xl bg-white overflow-hidden">
            <header className="bg-blush px-4 py-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
              <span><span className="text-ink/60">Order ID</span> <b>{o.orderNo}</b></span>
              <span><span className="text-ink/60">Date</span> {fmtDate(o.createdAt)}</span>
              <span className={`ml-auto text-xs px-3 py-1 rounded-full font-medium ${STATUS_BADGE[o.status]}`}>{o.status}</span>
            </header>
            <div className="px-4 pt-3 text-sm font-medium text-plum">{STATUS_MESSAGE[o.status]}</div>
            <div className="px-4 divide-y divide-line">
              {o.items.map((i) => {
                const p = pm.get(i.productId) || { hue: 300 };
                return (
                  <div key={i.id} className="py-3 flex gap-3 items-center text-sm">
                    <Visual p={{ image: p.image, hue: p.hue, name: "" }} className="w-14 h-[70px] rounded-md shrink-0" />
                    <div className="flex-1 min-w-0"><p className="font-medium">{i.name}</p><p className="text-ink/60">{[i.color, i.size].filter(Boolean).join(", ")}</p><p>Qty: {i.qty} x ${i.price.toLocaleString()}</p></div>
                    <p className="font-semibold whitespace-nowrap">${(i.qty * i.price).toLocaleString()}</p>
                  </div>
                );
              })}
            </div>
            <footer className="px-4 py-3 border-t border-line flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
              <span><span className="text-ink/60">Payment</span> {o.payment}</span>
              <span><span className="text-ink/60">Total</span> <b className="text-base">${o.total.toLocaleString()}</b></span>
              {(o.courierName || o.trackingId) && <span><span className="text-ink/60">Courier</span> {o.courierName}{o.trackingId && <> | ID: <b>{o.trackingId}</b></>}</span>}
              <span className="ml-auto flex gap-2">
                {o.trackingUrl && <a href={o.trackingUrl} target="_blank" rel="noopener noreferrer" className="border border-plum text-plum rounded-md px-4 py-2">Track Your Parcel</a>}
                <Link href={`/account/orders/${o.id}`} className="bg-plum text-white rounded-md px-4 py-2">View Details</Link>
              </span>
            </footer>
          </article>
        ))}
      </div>
    </>
  );
}
