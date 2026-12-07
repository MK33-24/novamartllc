import Link from "next/link";
import { db } from "@/lib/db";
import { getCustomer } from "@/lib/customer-auth";
import AutoRefresh from "@/components/AutoRefresh";

export const metadata = { title: "My Account" };
export const dynamic = "force-dynamic";

export default async function AccountLayout({ children }) {
  const c = await getCustomer();
  if (!c) return children; // login/register form page nijei dekhabe
  const unread = await db.notification.count({ where: { read: false, order: { customerId: c.id } } });
  return (
    <div className="mx-auto w-full max-w-5xl px-4 sm:px-6 py-6 sm:py-10 min-h-[60vh]">
      <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
        <div><h1 className="font-head text-3xl text-plum">My Account</h1><p className="text-sm text-ink/70">{c.name} | {c.mobile}</p></div>
        <nav className="flex gap-2 text-sm">
          <Link href="/account" className="border border-line rounded-full px-4 py-2 hover:border-plum">My Orders</Link>
          <Link href="/account/notifications" className="border border-line rounded-full px-4 py-2 hover:border-plum">Notifications{unread > 0 && <span className="ml-2 bg-red-600 text-white text-xs rounded-full px-2 py-0.5">{unread}</span>}</Link>
        </nav>
      </div>
      <AutoRefresh />
      {children}
    </div>
  );
}
