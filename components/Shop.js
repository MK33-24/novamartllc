"use client";
import { useMemo, useState } from "react";
import { COLORS, SIZES, PRICE_RANGES } from "@/lib/products";
import { useStore } from "./Store";
import ProductCard from "./ProductCard";
import HeroCarousel from "./HeroCarousel";

const chip = (on) => `px-3 py-2 sm:py-1.5 rounded-full border text-sm ${on ? "bg-plum text-white border-plum" : "border-line hover:border-plum"}`;

export default function Shop({ products, hasMore = false, categories = [], noColorCats = [], banners = [], catImages = {} }) {
  const { wish } = useStore();
  const [items, setItems] = useState(products);
  const [more, setMore] = useState(hasMore);
  const [loadingMore, setLoadingMore] = useState(false);
  const loadMore = async () => {
    setLoadingMore(true);
    try {
      const r = await fetch(`/api/products?offset=${items.length}&limit=24`);
      const j = await r.json();
      setItems((prev) => { const seen = new Set(prev.map((p) => p.id)); return [...prev, ...j.items.filter((p) => !seen.has(p.id))]; });
      setMore(j.hasMore);
    } finally {
      setLoadingMore(false);
    }
  };
  const [cat, setCat] = useState("All");
  const [type, setType] = useState("All");
  const [color, setColor] = useState("");
  const [size, setSize] = useState("");
  const [range, setRange] = useState(-1);
  const [sort, setSort] = useState("new");
  const [onlyWish, setOnlyWish] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  // color lage na emon category te color filter dekhabe na
  const colorApplies = cat === "All" || !noColorCats.includes(cat);

  const list = useMemo(() => {
    let l = items.filter((p) =>
      (cat === "All" || p.category === cat) && (type === "All" || p.kind === type) &&
      (!color || p.colors.includes(color)) && (!size || p.sizes.includes(size)) &&
      (range < 0 || (p.price >= PRICE_RANGES[range][1] && p.price <= PRICE_RANGES[range][2])) && (!onlyWish || wish.includes(p.id)));
    if (sort === "low") l = [...l].sort((a, b) => a.price - b.price);
    if (sort === "high") l = [...l].sort((a, b) => b.price - a.price);
    if (sort === "rating") l = [...l].sort((a, b) => b.rating - a.rating);
    return l;
  }, [items, cat, type, color, size, range, sort, onlyWish, wish]);

  const reset = () => { setCat("All"); setType("All"); setColor(""); setSize(""); setRange(-1); setOnlyWish(false); };
  const Group = ({ title, children }) => <div className="mb-6"><h4 className="font-semibold mb-2">{title}</h4><div className="flex flex-wrap gap-2">{children}</div></div>;

  return (
    <>
      <HeroCarousel banners={banners} />
      <section className="bg-blush">
        <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
          <h1 className="font-head text-3xl sm:text-4xl md:text-5xl text-plum max-w-xl leading-tight">Smart tech for every day</h1>
          <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-3">
            {categories.map((c, i) => (
              <a key={c} href="#shop" onClick={() => setCat(c)} className="relative overflow-hidden rounded-lg p-3 sm:p-4 h-24 sm:h-32 lg:h-40 flex items-end font-head text-xl text-white" style={{ background: `linear-gradient(160deg, hsl(${300 + i * 25} 30% 55%), hsl(${300 + i * 25} 40% 28%))` }}>
                {catImages[c] && <img src={catImages[c]} alt="" className="absolute inset-0 h-full w-full object-cover" />}
                <span className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" aria-hidden="true" />
                <span className="relative">{c}</span>
              </a>
            ))}
          </div>
        </div>
      </section>

      <section id="shop" className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8 py-10 lg:grid lg:grid-cols-[240px_1fr] lg:gap-10">
        <aside className={`${filtersOpen ? "block mb-6 p-4 border border-line rounded-xl" : "hidden"} lg:block lg:mb-0 lg:p-0 lg:border-0 lg:rounded-none`}>
          <Group title="Category">
            {["All", ...categories].map((c) => <button key={c} onClick={() => setCat(c)} className={chip(cat === c)}>{c}</button>)}
          </Group>
          <Group title="Type">
            {[["All", "All"], ["Single", "Single"], ["Combo", "Combo"]].map(([v, l]) => <button key={v} onClick={() => setType(v)} className={chip(type === v)}>{l}</button>)}
          </Group>
          {colorApplies && (
            <Group title="Color">
              {Object.entries(COLORS).map(([n, hex]) => (
                <button key={n} onClick={() => setColor(color === n ? "" : n)} title={n} aria-label={n} className={`w-8 h-8 rounded-full border-2 ${color === n ? "border-plum" : "border-line"}`} style={{ background: hex }} />
              ))}
            </Group>
          )}
          <Group title="Price (Tk)">
            {PRICE_RANGES.map((r, i) => <button key={r[0]} onClick={() => setRange(range === i ? -1 : i)} className={chip(range === i)}>{r[0]}</button>)}
          </Group>
          <Group title="Size">
            {SIZES.map((s) => <button key={s} onClick={() => setSize(size === s ? "" : s)} className={chip(size === s)}>{s}</button>)}
          </Group>
          <label className="flex items-center gap-2 text-sm mb-4"><input type="checkbox" checked={onlyWish} onChange={(e) => setOnlyWish(e.target.checked)} /> Wishlist only</label>
          <button onClick={reset} className="text-sm underline text-plum">Clear all filters</button>
        </aside>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
            <button onClick={() => setFiltersOpen(!filtersOpen)} className="lg:hidden border border-line rounded-md px-4 py-2.5 text-sm font-medium">Filters</button>
            <p className="text-sm text-ink/70">{list.length} products</p>
            <select value={sort} onChange={(e) => setSort(e.target.value)} className="border border-line rounded-md px-3 py-2 text-sm" aria-label="Sort by">
              <option value="new">Newest</option><option value="low">Price: low to high</option>
              <option value="high">Price: high to low</option><option value="rating">Top rated</option>
            </select>
          </div>
          {list.length === 0
            ? <p className="py-16 text-center">No products match these filters. <button onClick={reset} className="underline text-plum">Clear filters</button></p>
            : <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-x-3 gap-y-8 sm:gap-x-5 sm:gap-y-10">{list.map((p) => <ProductCard key={p.id} p={p} />)}</div>}
          {more && (
            <div className="mt-8 text-center">
              <button onClick={loadMore} disabled={loadingMore} className="rounded-full border border-plum px-6 py-2.5 font-medium text-plum hover:bg-blush disabled:opacity-50">{loadingMore ? "Loading..." : "Load more products"}</button>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
