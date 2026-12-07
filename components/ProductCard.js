"use client";
import { useEffect, useRef, useState } from "react";
import { useStore } from "./Store";

export const Visual = ({ p, className = "" }) => p.image
  ? <img src={p.image} alt={p.name} className={`object-cover ${className}`} />
  : <div className={`flex items-end p-3 font-head text-white/90 ${className}`} style={{ background: `linear-gradient(160deg, hsl(${p.hue} 35% 62%), hsl(${p.hue} 40% 30%))` }}>{p.name}</div>;

const BRAND = "bg-[#7B5A4A]";
// Card er video: muted, loop. Screen e ashle play, chole gele pause (data bachano)
function CardVideo({ src, poster, className }) {
  const ref = useRef(null);
  useEffect(() => {
    const v = ref.current;
    if (!v || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) v.play().catch(() => {}); else v.pause(); }, { threshold: 0.5 });
    io.observe(v);
    return () => io.disconnect();
  }, []);
  return <video ref={ref} src={src} poster={poster || undefined} muted loop playsInline preload="metadata" className={`object-cover ${className}`} />;
}
const SearchIcon = () => <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>;
const HeartIcon = ({ on }) => <svg viewBox="0 0 24 24" className="w-4 h-4" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M12 21s-7-4.5-9.5-9A5.5 5.5 0 0 1 12 6a5.5 5.5 0 0 1 9.5 6c-2.5 4.5-9.5 9-9.5 9z" /></svg>;

export default function ProductCard({ p }) {
  const { wish, toggleWish, open, addToCart } = useStore();
  const [qty, setQty] = useState(1);
  const liked = wish.includes(p.id);
  const out = p.stock <= 0;
  const hasOld = p.oldPrice && p.oldPrice > p.price;
  const off = hasOld ? Math.round(((p.oldPrice - p.price) / p.oldPrice) * 100) : 0;
  const simple = p.sizes.length <= 1 && p.colors.length <= 1;
  // Ekta option logic: size/color lagle quick view khule select korbe, na lagle sathe sathe cart e jabe
  const add = () => {
    if (out) return;
    if (simple) addToCart(p, p.sizes[0] || "", p.colors[0] || "", Math.min(qty, p.stock));
    else open("quick", p);
  };
  return (
    <div className="group flex h-full flex-col">
      <div className="relative">
        <button onClick={() => open("quick", p)} className="block w-full" aria-label={`Quick view ${p.name}`}>
          {p.video ? <CardVideo src={p.video} poster={p.image} className={`w-full aspect-[3/4] rounded-sm ${out ? "opacity-60" : ""}`} /> : <Visual p={p} className={`w-full aspect-[3/4] rounded-sm ${out ? "opacity-60" : ""}`} />}
        </button>
        <div className="absolute top-2 left-2 flex flex-col items-start gap-1.5 pointer-events-none">
          {off > 0 && <span className="bg-ink/85 text-white text-xs font-semibold rounded-full w-11 h-11 flex items-center justify-center">-{off}%</span>}
          {p.isNew && <span className="bg-green-600 text-white text-[11px] font-bold rounded-full w-11 h-11 flex items-center justify-center">NEW</span>}
          {p.kind === "Combo" && <span className="bg-plum text-white text-[10px] font-bold rounded px-2 py-1">COMBO</span>}
        </div>
        {out && <span className="absolute bottom-2 left-2 bg-ink text-white text-xs rounded px-2 py-1">Out of stock</span>}
        <div className="absolute top-2 right-2 bg-white shadow-sm flex flex-col divide-y divide-line opacity-100 md:opacity-0 md:group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
          <button onClick={() => open("quick", p)} aria-label="Quick view" className="w-9 h-9 flex items-center justify-center hover:text-plum"><SearchIcon /></button>
          <button onClick={() => toggleWish(p.id)} aria-label={liked ? "Remove from wishlist" : "Add to wishlist"} className={`w-9 h-9 flex items-center justify-center ${liked ? "text-red-600" : "hover:text-plum"}`}><HeartIcon on={liked} /></button>
        </div>
      </div>
      <h3 className="mt-3 h-[2.6rem] line-clamp-2 overflow-hidden text-center font-head text-[13px] leading-[1.3rem] text-ink sm:text-base">{p.name}</h3>
      <p className="mt-0.5 h-4 truncate text-center text-xs text-ink/60">{p.category}</p>
      <p className="mt-1 flex h-6 items-center justify-center text-center text-sm">
        {hasOld && <s className="text-ink/50 mr-2">${p.oldPrice.toLocaleString()}</s>}
        <b>${p.price.toLocaleString()}</b>
      </p>
      <div className="mt-auto flex w-full items-stretch gap-1.5 pt-2">
        <div className="flex h-10 shrink-0 items-center border border-line text-sm">
          <button onClick={() => setQty(Math.max(1, qty - 1))} className="px-2 py-1.5" aria-label="Decrease">−</button>
          <span className="w-7 text-center">{qty}</span>
          <button onClick={() => setQty(Math.min(Math.max(1, p.stock), qty + 1))} className="px-2 py-1.5" aria-label="Increase">+</button>
        </div>
        <button onClick={add} disabled={out} className={`${BRAND} min-w-0 flex-1 text-white text-[11px] sm:text-xs font-semibold uppercase tracking-wide px-2 sm:px-3 h-10 leading-tight disabled:opacity-40`}>{out ? "Out of stock" : "Add to cart"}</button>
      </div>
    </div>
  );
}
