"use client";
import { useEffect, useState } from "react";

const DEFAULT = { id: 0, image: "", label: "New arrivals", title: "Smart tech, smart prices", subtitle: "Phones, laptops, audio and everyday gadgets picked for quality and value.", btn1Text: "Shop Now", btn1Link: "#shop", btn2Text: "Contact Us", btn2Link: "#" };

export default function HeroCarousel({ banners = [] }) {
  const slides = banners.length ? banners : [DEFAULT];
  const n = slides.length;
  const [i, setI] = useState(0);
  useEffect(() => {
    if (n < 2) return;
    const t = setInterval(() => setI((x) => (x + 1) % n), 5000);
    return () => clearInterval(t);
  }, [n]);
  const cur = slides[Math.min(i, n - 1)];
  const go = (d) => setI((x) => (x + d + n) % n);
  return (
    <section className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6" aria-roledescription="carousel" aria-label="Promotions">
      <div className="relative overflow-hidden rounded-2xl min-h-[240px] sm:min-h-[340px] bg-gradient-to-r from-[#0B1F4B] via-[#15307A] to-[#FF6B00]">
        {cur.image && <img key={cur.image} src={cur.image} alt="" className="absolute inset-0 h-full w-full object-cover" />}
        <div className="absolute inset-0 bg-gradient-to-r from-[#0B1F4B]/90 via-[#0B1F4B]/55 to-transparent" aria-hidden="true" />

        <div className="relative z-10 flex min-h-[240px] sm:min-h-[340px] max-w-xl flex-col justify-center px-6 py-10 sm:px-12 text-white">
          {cur.label && <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/80">{cur.label}</p>}
          <h2 className="mt-2 text-3xl sm:text-5xl font-bold leading-tight">{cur.title}</h2>
          {cur.subtitle && <p className="mt-3 max-w-md text-sm sm:text-base text-white/85">{cur.subtitle}</p>}
          <div className="mt-6 flex flex-wrap gap-3">
            {cur.btn1Text && <a href={cur.btn1Link || "#shop"} className="rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-ink hover:bg-white/90">{cur.btn1Text}</a>}
            {cur.btn2Text && <a href={cur.btn2Link || "#"} className="rounded-full border border-white/70 px-5 py-2.5 text-sm font-semibold hover:bg-white/10">{cur.btn2Text}</a>}
          </div>
        </div>

        {n > 1 && (
          <>
            <button onClick={() => go(-1)} aria-label="Previous slide" className="absolute left-3 top-1/2 z-20 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 hover:bg-white">‹</button>
            <button onClick={() => go(1)} aria-label="Next slide" className="absolute right-3 top-1/2 z-20 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 hover:bg-white">›</button>
            <div className="absolute bottom-4 right-6 z-20 flex gap-2">
              {slides.map((b, k) => (
                <button key={b.id + "-" + k} onClick={() => setI(k)} aria-label={`Slide ${k + 1}`} className={`h-1.5 rounded-full transition-all ${k === i ? "w-8 bg-white" : "w-4 bg-white/50"}`} />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
