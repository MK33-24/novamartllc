import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { db, fmtDate } from "@/lib/db";
import { getCustomer } from "@/lib/customer-auth";
import { STATUS_BADGE, STATUS_MESSAGE } from "@/lib/constants";
import { invoiceNo } from "@/lib/profit";
import OrderTimeline from "@/components/OrderTimeline";
import PayOnline from "@/components/PayOnline";
import { getSettings } from "@/lib/settings";
import { Visual } from "@/components/ProductCard";

export const dynamic = "force-dynamic";
const day = (d) => new Date(d).toLocaleDateString("en-GB", { timeZone: "America/Denver", day: "2-digit", month: "short", year: "numeric" });

export default async function OrderDetails({ params }) {
  const st = await getSettings();
  const c = await getCustomer();
  if (!c) redirect("/account");
  // Shudhu nijer order dekha jabe
  const o = await db.order.findFirst({ where: { id: Number(params.id) || 0, customerId: c.id }, include: { items: true, logs: { orderBy: { createdAt: "asc" } } } });
  if (!o) notFound();
  await db.notification.updateMany({ where: { orderId: o.id, read: false }, data: { read: true } });
  const prods = await db.product.findMany({ where: { id: { in: o.items.map((i) => i.productId).filter(Boolean) } }, select: { id: true, image: true, hue: true } });
  const pm = new Map(prods.map((p) => [p.id, p]));
  const gross = o.items.reduce((s, i) => s + i.price * i.qty, 0);
  const hasCourier = o.courierName || o.trackingId || o.trackingUrl || o.shipDate || o.courierNote;
  return (
    <>
      <Link href="/account" className="underline text-sm">Back to My Orders</Link>
      <div className="flex flex-wrap items-center gap-3 mt-3">
        <h2 className="font-head text-2xl text-plum">Order {o.orderNo}</h2>
        <span className={`text-xs px-3 py-1 rounded-full font-medium ${STATUS_BADGE[o.status]}`}>{o.status}</span>
        <a href={`/account/orders/${o.id}/invoice`} className="ml-auto border border-plum text-plum rounded-md px-4 py-2 text-sm">Download Invoice ({invoiceNo(o)})</a>
      </div>
      <p className="mt-2 text-lg font-medium text-plum">{STATUS_MESSAGE[o.status]}</p>
      <p className="text-sm text-ink/60">Placed on {fmtDate(o.createdAt)}</p>

      <div className="grid gap-5 lg:grid-cols-2 mt-5">
        <section className="border border-line rounded-xl bg-white p-4 sm:p-5">
          <h3 className="font-head text-xl text-plum mb-3">Order tracking</h3>
          <OrderTimeline order={o} logs={o.logs} />
        </section>

        <div className="space-y-5">
          <section className="border border-line rounded-xl bg-white p-4 sm:p-5">
            <h3 className="font-head text-xl text-plum mb-3">Courier & parcel tracking</h3>
            {!hasCourier ? <p className="text-sm text-ink/70">Courier details are not added yet. They will appear here once your parcel is shipped.</p> : (
              <dl className="text-sm grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
                {o.courierName && <><dt className="text-ink/60">Courier</dt><dd className="font-medium">{o.courierName}</dd></>}
                {o.trackingId && <><dt className="text-ink/60">Tracking ID</dt><dd className="font-medium break-all">{o.trackingId}</dd></>}
                {o.shipDate && <><dt className="text-ink/60">Shipping date</dt><dd>{day(o.shipDate)}</dd></>}
                {o.courierNote && <><dt className="text-ink/60">Delivery note</dt><dd>{o.courierNote}</dd></>}
              </dl>
            )}
            {o.trackingUrl && <a href={o.trackingUrl} target="_blank" rel="noopener noreferrer" className="inline-block mt-4 bg-plum text-white rounded-md px-5 py-3 font-medium">Track Your Parcel</a>}
          </section>

          <section className="border border-line rounded-xl bg-white p-4 sm:p-5 text-sm">
            <h3 className="font-head text-xl text-plum mb-3">Delivery & payment</h3>
            <p><span className="text-ink/60">Name</span> {o.name}</p>
            <p><span className="text-ink/60">Mobile</span> {o.mobile}</p>
            <p><span className="text-ink/60">Address</span> {o.address}</p>
            <p><span className="text-ink/60">Payment method</span> {o.payment}</p>
            <p><span className="text-ink/60">Paid</span> {o.amountPaid > 0 ? `$${o.amountPaid.toLocaleString()}${o.amountPaid >= o.total ? " (fully paid)" : " (partial)"}` : "Not received yet"}</p>
            {o.payment !== "Cash on Delivery" && o.amountPaid < o.total && !["Cancelled", "Returned"].includes(o.status) && (
              <PayOnline orderNo={o.orderNo} payment={o.payment} />
            )}
          </section>
        </div>
      </div>

      <section className="border border-line rounded-xl bg-white p-4 sm:p-5 mt-5">
        <h3 className="font-head text-xl text-plum mb-2">Items</h3>
        <div className="divide-y divide-line">
          {o.items.map((i) => {
            const p = pm.get(i.productId) || { hue: 300 };
            return (
              <div key={i.id} className="py-3 flex gap-3 items-center text-sm">
                <Visual p={{ image: p.image, hue: p.hue, name: "" }} className="w-16 h-20 rounded-md shrink-0" />
                <div className="flex-1 min-w-0"><p className="font-medium">{i.name}</p><p className="text-ink/60">{[i.color, i.size].filter(Boolean).join(", ")}</p><p>Qty: {i.qty} x ${i.price.toLocaleString()}</p></div>
                <p className="font-semibold whitespace-nowrap">${(i.qty * i.price).toLocaleString()}</p>
              </div>
            );
          })}
        </div>
        <div className="mt-3 pt-3 border-t border-line text-sm space-y-1 sm:max-w-xs sm:ml-auto">
          <p className="flex justify-between"><span>Subtotal</span><span>${gross.toLocaleString()}</span></p>
          {o.discount > 0 && <p className="flex justify-between"><span>Discount</span><span>- ${o.discount.toLocaleString()}</span></p>}
          <p className="flex justify-between"><span>Delivery</span><span>{o.deliveryFee > 0 ? "$" + o.deliveryFee : "Free"}</span></p>
          <p className="flex justify-between font-semibold text-base"><span>Total</span><span>${o.total.toLocaleString()}</span></p>
        </div>
      </section>
    </>
  );
}
