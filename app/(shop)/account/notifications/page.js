import Link from "next/link";
import { redirect } from "next/navigation";
import { db, fmtDate } from "@/lib/db";
import { getCustomer } from "@/lib/customer-auth";
import { markAllRead } from "@/lib/customer-actions";

export const dynamic = "force-dynamic";

export default async function Notifications() {
  const c = await getCustomer();
  if (!c) redirect("/account");
  const list = await db.notification.findMany({ where: { order: { customerId: c.id } }, orderBy: { createdAt: "desc" }, take: 100, include: { order: { select: { id: true, orderNo: true } } } });
  const unread = list.filter((n) => !n.read).length;
  return (
    <>
      <div className="flex items-center gap-3 mb-3">
        <h2 className="font-head text-2xl text-plum">Notifications</h2>
        {unread > 0 && <form action={markAllRead} className="ml-auto"><button className="underline text-sm">Mark all as read ({unread})</button></form>}
      </div>
      {list.length === 0 && <p className="border border-line rounded-xl p-10 text-center">No notifications yet. You will see order status updates here.</p>}
      <ul className="border border-line rounded-xl bg-white divide-y divide-line">
        {list.map((n) => (
          <li key={n.id}>
            <Link href={`/account/orders/${n.order.id}`} className={`flex gap-3 p-4 hover:bg-blush/60 ${n.read ? "" : "bg-blush/70"}`}>
              <span className={`mt-2 w-2 h-2 rounded-full shrink-0 ${n.read ? "bg-gray-300" : "bg-red-600"}`} aria-label={n.read ? "Read" : "Unread"} />
              <span className="flex-1"><span className={`block text-sm ${n.read ? "" : "font-semibold"}`}>{n.message}</span><span className="block text-xs text-ink/60 mt-1">{fmtDate(n.createdAt)}</span></span>
              <span className="text-sm underline self-center">View</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
