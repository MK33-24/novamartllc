"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
const Ctx = createContext(null);
export const useStore = () => useContext(Ctx);

export function StoreProvider({ children, customer = null, shop = {} }) {
  const [cart, setCart] = useState([]);
  const [wish, setWish] = useState([]);
  const [ui, setUi] = useState({ cart: false, quick: null });
  const [notice, setNotice] = useState(null);
  const clearNotice = useCallback(() => setNotice(null), []);

  useEffect(() => {
    try { const d = JSON.parse(localStorage.getItem("shop") || "{}"); setCart(d.cart || []); setWish(d.wish || []); } catch {}
  }, []);
  useEffect(() => { try { localStorage.setItem("shop", JSON.stringify({ cart, wish })); } catch {} }, [cart, wish]);

  const open = (k, v = true) => setUi((u) => ({ ...u, [k]: v }));
  const addToCartRaw = (p, size, color, qty = 1) => setCart((c) => {
    const i = c.findIndex((x) => x.id === p.id && x.size === size && x.color === color);
    if (i >= 0) return c.map((x, j) => (j === i ? { ...x, qty: x.qty + qty } : x));
    return [...c, { id: p.id, name: p.name, price: p.price, hue: p.hue, image: p.image, size, color, qty, free: !!p.freeDelivery }];
  });
  const addToCart = (p, size, color, qty = 1) => {
    addToCartRaw(p, size, color, qty);
    setNotice({ id: Date.now(), text: `${p.name}${size ? ` (${size})` : ""} added to cart` });
  };
  const changeQty = (i, d) => setCart((c) => c.map((x, j) => (j === i ? { ...x, qty: Math.max(1, x.qty + d) } : x)));
  const removeItem = (i) => setCart((c) => c.filter((_, j) => j !== i));
  const toggleWish = (id) => setWish((w) => (w.includes(id) ? w.filter((x) => x !== id) : [...w, id]));
  const total = cart.reduce((s, x) => s + x.price * x.qty, 0);
  const count = cart.reduce((s, x) => s + x.qty, 0);

  return <Ctx.Provider value={{ cart, wish, user: customer, shop, ui, open, addToCart, notice, clearNotice, changeQty, removeItem, clearCart: () => setCart([]), toggleWish, total, count }}>{children}</Ctx.Provider>;
}
