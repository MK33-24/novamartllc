import Link from "next/link";
import { notFound } from "next/navigation";
import { db, fmtDate } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { updateOrderStatus, updateOrderCosts, updateOrderTracking, markPaymentReceived } from "@/lib/actions";
import { STATUSES, STATUS_BADGE, STOCK_STATUSES } from "@/lib/constants";
import { calc, invoiceNo } from "@/lib/profit";
import ConfirmButton from "@/components/admin/ConfirmButton";
import { SHOP_NAME, PHONE, ADDRESS, EMAIL } from "@/lib/config";
import PrintButton from "@/components/admin/PrintButton";

export const dynamic = "force-dynamic";
const inp = "w-full border border-line rounded-md px-3 py-2";
const Line = ({ l, v, bold, neg }) => <div className={`flex justify-between py-1.5 border-b border-line last:border-0 ${bold ? "font-semibold text-base" : ""}`}><span>{l}</span><span className={neg ? "text-red-700" : ""}>{v}</span></div>;
const tk = (n) => `$${Math.abs(n).toLocaleString()}`;

export default async function OrderDetail({ params, searchParams }) {
  requireAdmin();
  const o = await db.order.findUnique({ where: { id: Number(params.id) || 0 }, include: { items: true, logs: { orderBy: { createdAt: "desc" } } } });
  if (!o) notFound();
  const prior = await db.order.count({ where: { mobile: o.mobile } });
  const c = calc(o);
  const shipDay = o.shipDate ? new Date(o.shipDate).toLocaleDateString("en-CA", { timeZone: "America/Denver" }) : "";
  const noCost = o.items.some((i) => !i.cost);
  return (
    <>
      <div className="flex flex-wrap items-center gap-3 mb-3 print:hidden">
        <Link href="/admin/orders" className="underline text-sm">Back to orders</Link>
        <div className="ml-auto flex gap-2">
          <a href={`/admin/orders/${o.id}/invoice`} className="bg-plum text-white rounded-md px-4 py-2 text-sm">Download PDF invoice</a>
          <PrintButton className="border border-plum text-plum rounded-md px-4 py-2 text-sm">Print</PrintButton>
        </div>
      </div>
      {searchParams.saved && <p className="mb-3 text-green-800 text-sm print:hidden">Saved.</p>}
      {searchParams.error && <p className="mb-3 text-red-700 text-sm print:hidden">{searchParams.error}</p>}

      <div className="bg-white border border-line rounded-xl p-5 sm:p-8 print:border-0 print:p-0">
        <div className="flex flex-wrap justify-between gap-4 border-b border-line pb-4">
          <div>
            <p className="font-head text-2xl text-plum">{SHOP_NAME}</p>
            <p className="text-sm text-ink/70">{ADDRESS}<br />{PHONE} | {EMAIL}</p>
          </div>
          <div className="text-sm sm:text-right">
            <p className="text-lg font-semibold">Invoice {invoiceNo(o)}</p>
            <p>Order {o.orderNo}</p>
            <p>{fmtDate(o.createdAt)}</p>
            <span className={`inline-block mt-1 text-xs px-2 py-1 rounded-full ${STATUS_BADGE[o.status]}`}>{o.status}</span>
          </div>
        </div>
        <div className="grid sm:grid-cols-2 gap-4 py-4 text-sm">
          <div className="space-y-1">
            <p className="font-semibold">Bill to</p>
            <p>{o.name}</p>
            <p>Mobile: <a className="underline" href={`tel:${o.mobile}`}>{o.mobile}</a></p>
            <p>Address: {o.address}</p>
            <p className="print:hidden"><Link className="underline" href={`/admin/customers/${o.mobile}`}>Customer profile ({prior} order)</Link></p>
          </div>
          <div className="space-y-1"><p className="font-semibold">Payment</p><p>{o.payment}{o.paymentRef ? ` · Trx ID: ${o.paymentRef}` : ""}</p></div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead><tr className="border-y border-line text-ink/70"><th className="py-2 pr-3">Item</th><th className="pr-3">Size / Color</th><th className="pr-3">Price</th><th className="pr-3">Qty</th><th className="text-right">Amount</th></tr></thead>
            <tbody>{o.items.map((i) => (
              <tr key={i.id} className="border-b border-line"><td className="py-2 pr-3">{i.name}</td><td className="pr-3">{[i.size, i.color].filter(Boolean).join(" / ")}</td><td className="pr-3">${i.price.toLocaleString()}</td><td className="pr-3">{i.qty}</td><td className="text-right">${(i.price * i.qty).toLocaleString()}</td></tr>
            ))}</tbody>
            <tfoot>
              <tr><td colSpan={4} className="pt-3 text-right">Subtotal</td><td className="pt-3 text-right">${c.gross.toLocaleString()}</td></tr>
              {o.discount > 0 && <tr><td colSpan={4} className="text-right">Discount</td><td className="text-right">- ${o.discount.toLocaleString()}</td></tr>}
              <tr><td colSpan={4} className="text-right">Delivery</td><td className="text-right">{o.deliveryFee > 0 ? "$" + o.deliveryFee : "Free"}</td></tr>
              <tr><td colSpan={4} className="pt-1 text-right font-semibold">Total</td><td className="pt-1 text-right font-semibold text-lg">${o.total.toLocaleString()}</td></tr>
            </tfoot>
          </table>
        </div>
        <p className="hidden print:block mt-8 text-sm text-center">Thank you for shopping with {SHOP_NAME}.</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2 mt-4 print:hidden">
        <section className="bg-white border border-line rounded-xl p-4">
          <h3 className="font-head text-xl text-plum mb-2">Profit (this order)</h3>
          <Line l="Selling price" v={tk(c.gross)} />
          <Line l="Discount" v={c.discount ? `- ${tk(c.discount)}` : "$0"} />
          <Line l="Net sale (customer pays)" v={tk(c.net)} bold />
          <Line l="Product purchase cost" v={`- ${tk(c.cost)}`} />
          <Line l="Courier cost" v={`- ${tk(c.courier)}`} />
          <Line l="Packaging cost" v={`- ${tk(c.packaging)}`} />
          <Line l="Other expenses" v={`- ${tk(c.other)}`} />
          <Line l="Net profit" v={`${c.profit < 0 ? "- " : ""}${tk(c.profit)}`} bold neg={c.profit < 0} />
          {!c.active && <p className="text-xs text-ink/60 mt-2">{o.status} order: no sale or product cost is counted. Courier and packaging costs are shown as a loss.</p>}
          {noCost && c.active && <p className="text-xs text-amber-800 mt-2">A product has purchase cost 0. Set the cost price on the Products page; it is saved automatically when the order is Confirmed.</p>}
        </section>

        <div className="grid gap-4 content-start">
          <section className="bg-white border border-line rounded-xl p-4 space-y-3 print:hidden">
            <h3 className="font-head text-xl text-plum">Payment</h3>
            <p className="text-sm">Method: <b>{o.payment}</b>{o.paymentRef ? <> · Trx ID: <b>{o.paymentRef}</b></> : null}</p>
            <p className="text-sm">
              Order total: <b>${o.total.toLocaleString()}</b> · Received: <b>${o.amountPaid.toLocaleString()}</b> ·{" "}
              <span className={o.amountPaid >= o.total ? "font-semibold text-green-800" : "font-semibold text-amber-800"}>{o.amountPaid >= o.total ? "Paid" : "Pending"}</span>
            </p>
            <form action={markPaymentReceived} className="flex flex-wrap items-end gap-2">
              <input type="hidden" name="id" value={o.id} />
              <label className="text-sm">Amount received (Tk)<input name="amount" type="number" min="0" defaultValue={o.amountPaid || o.total} className="block w-40 rounded-md border px-3 py-2" /></label>
              <button className="rounded-md bg-plum px-4 py-2 text-sm text-white">Confirm payment & notify customer</button>
            </form>
          </section>

          <form action={updateOrderCosts} className="bg-white border border-line rounded-xl p-4 grid grid-cols-2 gap-3">
            <h3 className="font-head text-xl text-plum col-span-2">Discount & expenses</h3>
            <input type="hidden" name="id" value={o.id} />
            <label className="text-sm">Discount (Tk)<input name="discount" type="number" min="0" defaultValue={o.discount} className={inp} /></label>
            <label className="text-sm">Courier cost (Tk)<input name="courierCost" type="number" min="0" defaultValue={o.courierCost} className={inp} /></label>
            <label className="text-sm">Packaging cost (Tk)<input name="packagingCost" type="number" min="0" defaultValue={o.packagingCost} className={inp} /></label>
            <label className="text-sm">Other expenses (Tk)<input name="otherExpense" type="number" min="0" defaultValue={o.otherExpense} className={inp} /></label>
            <button className="col-span-2 bg-plum text-white rounded-md py-2">Save</button>
            <p className="col-span-2 text-xs text-ink/60">Discount reduces the order total (shown on the invoice).</p>
          </form>

          <form action={updateOrderStatus} className="bg-white border border-line rounded-xl p-4 space-y-3">
            <h3 className="font-head text-xl text-plum">Order status</h3>
            <input type="hidden" name="id" value={o.id} />
            <p className="text-sm">Current: <span className={`text-xs px-2 py-1 rounded-full ${STATUS_BADGE[o.status]}`}>{o.status}</span> <span className="text-ink/60">(the customer sees this change in My Orders immediately)</span></p>
            <div className="flex flex-wrap gap-2">
              {[["Pending", "Pending"], ["Confirmed", "Confirm Order"], ["Processing", "Processing"], ["Packaging", "Packaging"], ["Shipped", "Shipped"], ["Delivered", "Delivered"]].map(([v, l]) => (
                <button key={v} name="status" value={v} disabled={o.status === v} className={`rounded-md px-4 py-2 text-sm border ${o.status === v ? "bg-plum text-white border-plum opacity-60 cursor-default" : "border-plum text-plum hover:bg-blush"}`}>{l}</button>
              ))}
              <ConfirmButton msg="Cancel this order? The customer will get a notification." name="status" value="Cancelled" disabled={o.status === "Cancelled"} className="rounded-md px-4 py-2 text-sm border border-red-600 text-red-700 hover:bg-red-50 disabled:opacity-50">Cancel Order</ConfirmButton>
              <ConfirmButton msg="Mark this order as Returned?" name="status" value="Returned" disabled={o.status === "Returned"} className="rounded-md px-4 py-2 text-sm border border-orange-600 text-orange-800 hover:bg-orange-50 disabled:opacity-50">Returned</ConfirmButton>
            </div>
            <label className="flex items-start gap-2 text-sm"><input type="checkbox" name="restock" value="1" defaultChecked className="mt-1" /><span>Returned: the item came back and can be sold again, so add it back to stock. (Untick if it is damaged or lost.)</span></label>
            <p className="text-xs text-ink/60">Stock: <b>{o.stockDeducted ? "deducted" : "not deducted yet"}</b>. Confirm, Processing, Packaging, Shipped and Delivered deduct stock. Pending or Cancelled restore it.</p>
          </form>

          <form action={updateOrderTracking} className="bg-white border border-line rounded-xl p-4 grid sm:grid-cols-2 gap-3">
            <h3 className="font-head text-xl text-plum sm:col-span-2">Courier tracking</h3>
            <input type="hidden" name="id" value={o.id} />
            <label className="text-sm">Courier company
              <input name="courierName" list="couriers" defaultValue={o.courierName} placeholder="e.g. Steadfast" className={inp} />
              <datalist id="couriers">{["Steadfast", "Pathao Courier", "RedX", "Sundarban Courier", "Paperfly", "eCourier", "SA Paribahan"].map((c) => <option key={c} value={c} />)}</datalist>
            </label>
            <label className="text-sm">Tracking ID / Consignment ID<input name="trackingId" defaultValue={o.trackingId} className={inp} /></label>
            <label className="text-sm sm:col-span-2">Courier tracking URL<input name="trackingUrl" type="text" inputMode="url" defaultValue={o.trackingUrl} placeholder="https://..." className={inp} /></label>
            <label className="text-sm">Shipment date<input name="shipDate" type="date" defaultValue={shipDay} className={inp} /></label>
            <label className="text-sm">Additional delivery notes<input name="courierNote" defaultValue={o.courierNote} className={inp} /></label>
            <button className="sm:col-span-2 bg-plum text-white rounded-md py-2">Save Tracking Information</button>
            <p className="sm:col-span-2 text-xs text-ink/60">After saving, the customer sees the courier name, Tracking ID and the "Track Your Parcel" button right away. If you change the URL, the customer sees the new one.</p>
          </form>

          <section className="bg-white border border-line rounded-xl p-4">
            <h3 className="font-head text-xl text-plum mb-2">Status history</h3>
            <ul className="text-sm space-y-1">{o.logs.map((l) => <li key={l.id} className="flex justify-between gap-3"><span>{l.status}</span><span className="text-ink/60">{fmtDate(l.createdAt)}</span></li>)}{o.logs.length === 0 && <li className="text-ink/60">No history yet.</li>}</ul>
          </section>
        </div>
      </div>
    </>
  );
}
