"use client";
import { useState } from "react";
import { useStore } from "./Store";
import { Visual } from "./ProductCard";
import { COLORS, REVIEWS } from "@/lib/products";
import { WHATSAPP } from "@/lib/config";
import { DISTRICTS } from "@/lib/districts";
import { deliveryFee } from "@/lib/delivery";
import { WhatsAppIcon } from "@/components/SocialIcons";

const input = "w-full border border-line rounded-md px-3 py-2";
const btn = "w-full bg-plum text-white rounded-md py-3 font-medium";
const validMobile = (m) => /^01[3-9]\d{8}$/.test(m);

function Modal({ onClose, children, label }) {
  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-end sm:items-center justify-center sm:p-4" onClick={onClose}>
      <div role="dialog" aria-label={label} className="bg-white rounded-t-2xl sm:rounded-xl w-full max-w-2xl max-h-[92dvh] overflow-auto p-4 sm:p-6 relative" onClick={(e) => e.stopPropagation()}>
        <button onClick={onClose} aria-label="Close" className="absolute top-1 right-2 w-10 h-10 text-2xl">×</button>
        {children}
      </div>
    </div>
  );
}

function QuickView({ p }) {
  const { open, addToCart, wish, toggleWish } = useStore();
  const colorOpts = p.colors;
  const sizeOpts = p.sizes.length ? p.sizes : p.sizeNote ? [p.sizeNote] : [];
  const [colors, setColors] = useState(colorOpts.length === 1 ? [colorOpts[0]] : []);
  const [size, setSize] = useState(sizeOpts.length === 1 ? sizeOpts[0] : "");
  const [qty, setQty] = useState(1);
  const [err, setErr] = useState("");
  const baseImgs = p.images?.length ? p.images : p.image ? [p.image] : [];
  const imgs = [...baseImgs, ...Object.values(p.colorImages || {}).filter((u) => !baseImgs.includes(u))];
  const totalItems = Math.max(1, colors.length) * qty;
  const [idx, setIdx] = useState(0);
  const out = p.stock <= 0;
  const off = p.oldPrice && p.oldPrice > p.price ? Math.round(((p.oldPrice - p.price) / p.oldPrice) * 100) : 0;
  const step = (n) => setIdx((idx + n + imgs.length) % imgs.length);
  const add = (go) => {
    if (out) return;
    if (sizeOpts.length && !size) return setErr("Please select a size.");
    if (colorOpts.length && !colors.length) return setErr("Please select at least one color.");
    if (qty > p.stock) return setErr(`Only ${p.stock} left in stock.`);
    const list = colors.length ? colors : [""];
    list.forEach((c) => addToCart(p, size, c, qty));
    open("quick", null); if (go) open("cart");
  };
  const pill = (on) => `px-3 py-1 rounded-full border text-sm transition ${on ? "bg-[#C2185B] border-[#C2185B] text-white" : "border-[#F2B8CE] text-[#C2185B] bg-white hover:bg-[#FDF0F5]"}`;
  const Row = ({ label, children }) => (
    <div className="grid grid-cols-[84px_1fr] gap-3 items-center py-1.5 text-sm">
      <span className="text-ink/60">{label}</span>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
  const Empty = () => <span className="text-sm text-ink/40">Not set</span>;
  const usages = (p.usage || "").split(",").map((u) => u.trim()).filter(Boolean);
  return (
    <Modal onClose={() => open("quick", null)} label={p.name}>
      <div className="grid md:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] gap-6">
        <div className="flex gap-3">
          {imgs.length > 1 && (
            <div className="flex flex-col gap-2 max-h-[520px] overflow-y-auto shrink-0">
              {imgs.map((u, i) => (
                <button key={u} onClick={() => setIdx(i)} aria-label={`Photo ${i + 1}`} className={`relative w-16 h-20 rounded-md overflow-hidden border-2 shrink-0 ${i === idx ? "border-[#C2185B]" : "border-transparent"}`}>
                  <img src={u} alt="" className="w-full h-full object-cover" />
                  {i === idx && <span className="absolute bottom-1 right-1 bg-white rounded-full w-4 h-4 text-[10px] leading-4 text-center text-[#C2185B]">✓</span>}
                </button>
              ))}
            </div>
          )}
          <div className="relative flex-1 min-w-0">
            <Visual p={{ ...p, image: imgs[idx] }} className="w-full aspect-[3/4] rounded-md text-lg" />
            {imgs[idx] && (
              <a href={imgs[idx]} target="_blank" rel="noopener noreferrer" aria-label="View full image" className="absolute top-3 right-3 bg-white/95 rounded-md w-9 h-9 flex items-center justify-center shadow text-ink">⤢</a>
            )}
            {imgs.length > 1 && (
              <>
                <button onClick={() => step(-1)} aria-label="Previous photo" className="absolute left-2 top-1/2 -translate-y-1/2 bg-white/90 rounded-full w-8 h-8 shadow">‹</button>
                <button onClick={() => step(1)} aria-label="Next photo" className="absolute right-2 top-1/2 -translate-y-1/2 bg-white/90 rounded-full w-8 h-8 shadow">›</button>
              </>
            )}
            {p.code && <span className="absolute bottom-3 left-3 bg-black/65 text-white text-xs font-medium px-2.5 py-1 rounded">{p.code}</span>}
            <span className="absolute bottom-3 right-3 bg-black/65 text-white text-xs font-semibold px-2.5 py-1 rounded">${p.price.toLocaleString()}</span>
          </div>
        </div>

        <div className="min-w-0">
          {p.video && <video src={p.video} controls playsInline poster={p.image || undefined} className="mb-4 w-full rounded-md bg-black" />}
          <p className="text-xs tracking-[0.2em] uppercase text-[#C2185B]">Product details</p>
          <h2 className="mt-3 text-2xl font-semibold text-ink">{p.name}</h2>
          <p className="mt-2 text-2xl font-bold text-ink">
            ${p.price.toLocaleString()}
            {off > 0 && <s className="text-base font-normal text-ink/40 ml-2">${p.oldPrice.toLocaleString()}</s>}
          </p>
          {out
            ? <p className="mt-2 text-sm font-semibold text-red-700">Out of stock</p>
            : p.stock <= 5 && <p className="mt-2 text-sm font-semibold text-amber-800">Only {p.stock} left</p>}

          <p className="mt-6 text-xs font-semibold tracking-[0.15em] uppercase text-ink/50">Summary</p>
          <div className="mt-2 space-y-1">
            <Row label="Colors">{colorOpts.length ? colorOpts.map((c) => <button key={c} onClick={() => { if (!colors.includes(c) && p.colorImages?.[c]) setIdx(imgs.indexOf(p.colorImages[c])); setColors((prev) => (prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c])); }} className={pill(colors.includes(c))}>{c}</button>) : <Empty />}</Row>
            <Row label="Delivery">{p.freeDelivery ? <span className={pill(false)}>Free delivery</span> : <span className="text-sm text-ink/70">Flat $10 shipping</span>}</Row>
            <Row label="Material">{p.material ? <span className={pill(false)}>{p.material}</span> : <Empty />}</Row>
            <Row label="Size">{sizeOpts.length ? sizeOpts.map((s) => <button key={s} onClick={() => setSize(s)} className={pill(size === s)}>{s}</button>) : <Empty />}</Row>
            <Row label="Usages">{usages.length ? usages.map((u) => <span key={u} className={pill(false)}>{u}</span>) : <Empty />}</Row>
            {p.kind === "Combo" && p.combo.length > 0 && <Row label="Combo">{p.combo.map((c) => <span key={c} className={pill(false)}>{c}</span>)}</Row>}
          </div>

          <div className="flex items-center gap-3 mt-5">
            <div className="flex items-center border border-line rounded-md">
              <button onClick={() => setQty(Math.max(1, qty - 1))} className="w-9 h-9" aria-label="Decrease">−</button>
              <span className="w-8 text-center">{qty}</span>
              <button onClick={() => setQty(Math.min(Math.max(1, p.stock), qty + 1))} className="w-9 h-9" aria-label="Increase">+</button>
            </div>
            <button onClick={() => toggleWish(p.id)} className="ml-auto text-sm underline text-ink/70">{wish.includes(p.id) ? "♥ In wishlist" : "♡ Add to wishlist"}</button>
          </div>
          {err && <p className="mt-3 text-sm text-red-700">{err}</p>}
          <div className="grid grid-cols-2 gap-3 mt-5">
            <button onClick={() => add(false)} disabled={out} className="border border-[#C2185B] text-[#C2185B] rounded-md py-3 font-semibold uppercase text-sm tracking-wide disabled:opacity-40">{out ? "Out of stock" : `Add to cart${totalItems > 1 ? ` (${totalItems} items)` : ""}`}</button>
            <button onClick={() => add(true)} disabled={out} className="bg-[#C2185B] text-white rounded-md py-3 font-semibold uppercase text-sm tracking-wide disabled:opacity-40">Buy now</button>
          </div>
          {p.desc && <p className="mt-5 text-sm text-ink/80 leading-relaxed">{p.desc}</p>}
        </div>
      </div>
    </Modal>
  );
}

function Cart() {
  const { cart, total, user, shop, open, changeQty, removeItem, clearCart } = useStore();
  const [step, setStep] = useState("cart");
  const [f, setF] = useState({ name: user?.name || "", address: user?.address || "", pay: "Cash on Delivery", district: user?.district || "New Mexico", ref: "" });
  const [err, setErr] = useState("");
  const [orderNo, setOrderNo] = useState("");
  const [busy, setBusy] = useState(false);
  const fee = deliveryFee(cart, f.district);
  const place = async () => {
    if (!f.name.trim() || !f.address.trim()) return setErr("Enter your name and full address.");
    setBusy(true); setErr("");
    try {
      const res = await fetch("/api/orders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...f, items: cart.map((x) => ({ id: x.id, size: x.size, color: x.color, qty: x.qty })) }) });
      const data = await res.json();
      if (!res.ok) setErr(data.error || "Could not place the order. Try again.");
      else if (f.pay === "Cash on Delivery") { setOrderNo(data.orderNo); clearCart(); setStep("done"); }
      else {
        // Online payment: order toiri hoyeche, ekhon Stripe / PayPal page e pathai
        setOrderNo(data.orderNo); clearCart();
        const p = await fetch("/api/payments/create", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderNo: data.orderNo }) });
        const pd = await p.json().catch(() => ({}));
        if (p.ok && pd.url) { window.location.href = pd.url; return; }
        setStep("done");
      }
    } catch { setErr("Network problem. Check your connection and try again."); }
    setBusy(false);
  };
  return (
    <div className="fixed inset-0 z-50 bg-black/40" onClick={() => open("cart", false)}>
      <aside role="dialog" aria-label="Cart" onClick={(e) => e.stopPropagation()} className="absolute right-0 top-0 h-full w-full sm:max-w-md bg-white p-4 sm:p-5 overflow-auto">
        <div className="flex justify-between items-center mb-4"><h2 className="font-head text-2xl text-plum">{step === "checkout" ? "Checkout" : "Your cart"}</h2><button onClick={() => open("cart", false)} aria-label="Close" className="text-2xl">×</button></div>
        {step === "done" ? (
          <div className="py-10 text-center"><p className="text-lg font-semibold">Order placed</p><p className="mt-2">Your order number is {orderNo}. You can track it any time from My Orders.</p><a href="/account" className={`${btn} mt-6 block`}>Track my order</a><button onClick={() => open("cart", false)} className="underline mt-4">Continue shopping</button></div>
        ) : cart.length === 0 ? <p className="py-10 text-center">Your cart is empty. Pick something from the shop.</p> : (
          <>
            {cart.map((x, i) => (
              <div key={i} className="flex gap-3 py-3 border-b border-line">
                <Visual p={x} className="w-16 h-20 rounded-md text-[10px]" />
                <div className="flex-1 text-sm">
                  <p className="font-medium">{x.name}</p><p className="text-ink/70">{[x.color, x.size].filter(Boolean).join(", ")}</p>
                  <div className="flex items-center gap-2 mt-1"><button onClick={() => changeQty(i, -1)} className="w-7 h-7 border border-line rounded">−</button>{x.qty}<button onClick={() => changeQty(i, 1)} className="w-7 h-7 border border-line rounded">+</button><button onClick={() => removeItem(i)} className="ml-auto underline">Remove</button></div>
                </div>
                <p className="text-sm font-semibold">${(x.price * x.qty).toLocaleString()}</p>
              </div>
            ))}
            <p className="flex justify-between text-sm my-2"><span>Subtotal</span><span>${total.toLocaleString()}</span></p>
            <p className="flex justify-between text-sm my-2"><span>Delivery</span><span>{fee === 0 ? "Free" : `$${fee}`}</span></p>
            <p className="flex justify-between font-semibold text-lg my-4"><span>Total</span><span>${(total + fee).toLocaleString()}</span></p>
            {step === "cart" ? <button onClick={() => setStep("checkout")} className={btn}>Checkout</button> : !user ? (
              <div className="space-y-3 text-center">
                <p className="text-sm">Please log in or register before placing an order (name, mobile number and address). Your cart will be saved.</p>
                <a href="/account?next=/" className={`${btn} block`}>Login / Register</a>
              </div>
            ) : (
              <div className="space-y-3">
                <input className={input} placeholder="Full name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
                <p className="text-sm text-ink/70">Mobile: <b>{user.mobile}</b></p>
                <textarea className={input} placeholder="Full delivery address" rows={3} value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} />
                <label className="block text-sm">State
                  <select className={input} value={f.district} onChange={(e) => setF({ ...f, district: e.target.value })}>{DISTRICTS.map((d) => <option key={d}>{d}</option>)}</select>
                </label>
                <p className="text-sm">Delivery: <b>{fee === 0 ? "Free" : `$${fee} flat`}</b></p>
                <p className="font-semibold text-sm">Payment method</p>
                {["Cash on Delivery", "Card (Stripe)", "PayPal"].map((m) => <label key={m} className="flex items-center gap-2 text-sm"><input type="radio" name="pay" checked={f.pay === m} onChange={() => setF({ ...f, pay: m })} /> {m}</label>)}
                {err && <p className="text-sm text-red-700">{err}</p>}
                <button onClick={place} disabled={busy} className={`${btn} disabled:opacity-60`}>{busy ? "Placing order..." : "Place order"}</button>
              </div>
            )}
          </>
        )}
      </aside>
    </div>
  );
}

export default function Overlays() {
  const { ui } = useStore();
  return (
    <>
      {ui.quick && <QuickView key={ui.quick.id} p={ui.quick} />}
      {ui.cart && <Cart />}
      <a href={`https://wa.me/${WHATSAPP}?text=${encodeURIComponent("Hello, I have a question about a product.")}`} target="_blank" rel="noreferrer" aria-label="Chat on WhatsApp" className="fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-40 drop-shadow-lg transition hover:scale-105"><WhatsAppIcon className="w-14 h-14" /></a>
    </>
  );
}
