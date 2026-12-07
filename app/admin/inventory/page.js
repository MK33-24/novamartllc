import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { updateStock } from "@/lib/actions";
import { LOW_STOCK } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function Inventory({ searchParams }) {
  requireAdmin();
  const filter = ["low", "out"].includes(searchParams.filter) ? searchParams.filter : "";
  const all = await db.product.findMany({ orderBy: [{ stock: "asc" }, { name: "asc" }] });
  const pend = await db.orderItem.findMany({ where: { order: { status: "Pending" }, productId: { not: null } } });
  const pending = {};
  for (const i of pend) pending[i.productId] = (pending[i.productId] || 0) + i.qty;
  const list = all.filter((p) => (filter === "out" ? p.stock === 0 : filter === "low" ? p.stock <= LOW_STOCK : true));
  const units = all.reduce((s, p) => s + p.stock, 0);
  const value = all.reduce((s, p) => s + p.stock * p.price, 0);
  const lowN = all.filter((p) => p.stock > 0 && p.stock <= LOW_STOCK).length, outN = all.filter((p) => p.stock === 0).length;
  const stats = [["Total units", units.toLocaleString()], ["Stock value (Tk)", value.toLocaleString()], [`Low stock (${LOW_STOCK} or less)`, lowN], ["Out of stock", outN]];
  const tab = (on) => `px-3 py-1.5 rounded-full border text-sm ${on ? "bg-plum text-white border-plum" : "border-line bg-white"}`;
  return (
    <>
      <h2 className="font-head text-2xl text-plum mb-3">Inventory</h2>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {stats.map(([l, v]) => <div key={l} className="bg-white border border-line rounded-xl p-4"><p className="text-sm text-ink/70">{l}</p><p className="text-2xl font-semibold text-plum">{v}</p></div>)}
      </div>
      <div className="flex flex-wrap gap-2 my-4">
        <Link href="/admin/inventory" className={tab(!filter)}>All</Link>
        <Link href="/admin/inventory?filter=low" className={tab(filter === "low")}>Low + out</Link>
        <Link href="/admin/inventory?filter=out" className={tab(filter === "out")}>Out of stock</Link>
      </div>
      <div className="bg-white border border-line rounded-xl overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead><tr className="text-ink/60 border-b border-line"><th className="p-3">Product</th><th className="p-3">Category</th><th className="p-3">Price</th><th className="p-3">Stock status</th><th className="p-3">Pending order e</th><th className="p-3">Stock update</th></tr></thead>
          <tbody>
            {list.map((p) => (
              <tr key={p.id} className="border-b border-line last:border-0">
                <td className="p-3 min-w-[180px]">{p.name}{!p.active && <span className="ml-2 text-xs text-ink/50">(hidden)</span>}</td>
                <td className="p-3">{p.category}</td>
                <td className="p-3">${p.price.toLocaleString()}</td>
                <td className="p-3"><span className={`text-xs px-2 py-1 rounded-full ${p.stock === 0 ? "bg-red-100 text-red-900" : p.stock <= LOW_STOCK ? "bg-amber-100 text-amber-900" : "bg-green-100 text-green-900"}`}>{p.stock === 0 ? "Out of stock" : p.stock <= LOW_STOCK ? "Low" : "In stock"}</span></td>
                <td className="p-3">{pending[p.id] || 0}</td>
                <td className="p-3">
                  <form action={updateStock} className="flex gap-2">
                    <input type="hidden" name="id" value={p.id} />
                    <input name="stock" type="number" min="0" defaultValue={p.stock} className="w-24 border border-line rounded-md px-2 py-1.5" aria-label="Stock" />
                    <button className="underline">Save</button>
                  </form>
                </td>
              </tr>
            ))}
            {list.length === 0 && <tr><td colSpan={6} className="p-6 text-center">No products.</td></tr>}
          </tbody>
        </table>
      </div>
      <p className="text-sm text-ink/60 mt-3">Stock is reduced automatically when an order is Confirmed, and restored when it is Cancelled or Returned. "Pending order" means the order is not Confirmed yet, so its stock is not reduced yet.</p>
    </>
  );
}
