"use client";
import { useState } from "react";
import { useStore } from "./Store";
import { SHOP_NAME } from "@/lib/config";
import { logoutCustomer } from "@/lib/customer-actions";

export default function Header({ unread = 0, logo = "" }) {
  const { user, wish, count, open } = useStore();
  const [askLogout, setAskLogout] = useState(false);
  return (
    <>
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-line">
        <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-2">
          <a href="/" className="font-head text-xl sm:text-2xl text-plum truncate">
            {logo ? <img src={logo} alt={SHOP_NAME} className="h-9 sm:h-11 w-auto object-contain" /> : SHOP_NAME}
          </a>
          <nav className="flex items-center gap-3 sm:gap-4 text-sm shrink-0">
            {user ? (
              <>
                <a href="/account" className="hover:text-plum font-medium">My Orders</a>
                <a href="/account/notifications" aria-label={`Notifications, ${unread} unread`} className="relative hover:text-plum">
                  <span aria-hidden="true">🔔</span>
                  {unread > 0 && <span className="absolute -top-2 -right-3 bg-red-600 text-white text-[10px] leading-none rounded-full px-1.5 py-1">{unread > 9 ? "9+" : unread}</span>}
                </a>
                <button onClick={() => setAskLogout(true)} className="hover:text-plum">Logout</button>
              </>
            ) : <a href="/account" className="hover:text-plum">Login / Register</a>}
            <a href="/wishlist" aria-label="Wishlist" className="hover:text-plum">♥ {wish.length}</a>
            <button onClick={() => open("cart")} className="bg-plum text-white rounded-full px-3 py-2 sm:px-4 font-medium">Cart ({count})</button>
          </nav>
        </div>
      </header>

      {askLogout && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/40 px-4" role="dialog" aria-modal="true" aria-label="Log out confirmation">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-2xl">
            <p className="text-lg font-semibold">Do you want to log out?</p>
            <p className="mt-1 text-sm text-ink/70">Your cart will stay saved on this device.</p>
            <div className="mt-6 grid grid-cols-2 gap-3">
              <button onClick={() => setAskLogout(false)} className="rounded-full border border-line py-2.5 font-medium hover:bg-blush">No</button>
              <form action={logoutCustomer}>
                <button className="w-full rounded-full bg-plum py-2.5 font-medium text-white hover:opacity-90">Yes</button>
              </form>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
