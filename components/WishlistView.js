"use client";
import { useEffect, useState } from "react";
import { useStore } from "./Store";
import ProductCard from "./ProductCard";

export default function WishlistView() {
  const { wish } = useStore();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const key = wish.join(",");
  useEffect(() => {
    if (!key) { setItems([]); return; }
    let live = true;
    setLoading(true);
    fetch(`/api/products?ids=${key}`)
      .then((r) => r.json())
      .then((j) => { if (live) setItems(j.items); })
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [key]);
  return (
    <section className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="font-head text-3xl text-plum">My Wishlist ({items.length})</h1>
      {loading && <p className="mt-6 text-center text-ink/60">Loading...</p>}
      {!loading && items.length === 0 && (
        <p className="mt-8 text-center text-ink/70">Your wishlist is empty. Tap the heart on any product to save it here.</p>
      )}
      {items.length > 0 && (
        <div className="mt-6 grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-3 sm:gap-x-5 xl:grid-cols-4">
          {items.map((p) => <ProductCard key={p.id} p={p} />)}
        </div>
      )}
    </section>
  );
}
