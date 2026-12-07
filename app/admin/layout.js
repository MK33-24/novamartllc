import Link from "next/link";
import { isAdmin } from "@/lib/auth";
import { logoutAction } from "@/lib/actions";

export const metadata = { title: "Admin panel" };
const links = [["/admin", "Dashboard"], ["/admin/orders", "Orders"], ["/admin/products", "Products"], ["/admin/products/new", "+ New product"], ["/admin/categories", "Categories"], ["/admin/banners", "Banners"], ["/admin/settings", "Settings"], ["/admin/inventory", "Inventory"], ["/admin/customers", "Customers"], ["/admin/reports", "Reports"]];
export default function AdminLayout({ children }) {
  const authed = isAdmin();
  return (
    <div className="min-h-screen bg-blush">
      <nav className="bg-ink text-white print:hidden">
        <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
          <span className="font-head text-lg mr-2">Admin panel</span>
          {authed && <>
            {links.map(([h, l]) => <Link key={h} href={h} className="hover:underline">{l}</Link>)}
            <Link href="/" className="hover:underline text-white/70">View shop</Link>
            <form action={logoutAction} className="ml-auto"><button className="underline">Logout</button></form>
          </>}
        </div>
      </nav>
      <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8 py-6 print:p-0">{children}</div>
    </div>
  );
}
