import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { deleteProduct, toggleProduct } from "@/lib/actions";
import { LOW_STOCK } from "@/lib/constants";
import ConfirmButton from "@/components/admin/ConfirmButton";

export const dynamic = "force-dynamic";

export default async function Products({ searchParams }) {
  requireAdmin();
  const q = (searchParams.q || "").trim();
  const cat = searchParams.cat || "";
  const where = {};
  if (q) where.name = { contains: q, mode: "insensitive" };
  if (cat) where.category = cat;
  const [products, categories] = await Promise.all([
    db.product.findMany({ where, orderBy: [{ createdAt: "desc" }, { id: "desc" }] }),
    db.category.findMany({ orderBy: [{ sortOrder: "asc" }, { id: "asc" }] }),
  ]);
  return (
    <>
      <div className="flex flex-wrap items-center gap-3 mb-3">
        <h2 className="font-head text-2xl text-plum">All products ({products.length})</h2>
        <Link href="/admin/products/new" className="ml-auto bg-plum text-white rounded-md px-5 py-2.5 font-medium">+ Add new product</Link>
      </div>
      {searchParams.saved && <p className="mb-3 text-green-800 text-sm">Saved. It is now live on the shop.</p>}
      <form className="flex flex-wrap gap-2 mb-3">
        <input name="q" defaultValue={q} placeholder="Search product name" className="border border-line rounded-md px-3 py-2 bg-white" />
        <select name="cat" defaultValue={cat} className="border border-line rounded-md px-3 py-2 bg-white"><option value="">All categories</option>{categories.map((c) => <option key={c.id}>{c.name}</option>)}</select>
        <button className="bg-plum text-white rounded-md px-4">Filter</button>
        {(q || cat) && <Link href="/admin/products" className="underline self-center text-sm">Clear</Link>}
      </form>
      <div className="bg-white border border-line rounded-xl overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead><tr className="text-ink/60 border-b border-line"><th className="p-3">Product</th><th className="p-3">Type</th><th className="p-3">Code</th><th className="p-3">Category</th><th className="p-3">Cost</th><th className="p-3">Price</th><th className="p-3">Stock</th><th className="p-3">Status</th><th className="p-3">Actions</th></tr></thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id} className="border-b border-line last:border-0">
                <td className="p-3 flex items-center gap-3 min-w-[200px]">
                  {p.image ? <img src={p.image} alt="" className="w-10 h-12 object-cover rounded" /> : <div className="w-10 h-12 rounded" style={{ background: `hsl(${p.hue} 35% 55%)` }} />}
                  {p.name}
                </td>
                <td className="p-3">{p.kind}</td>
                <td className="p-3">{p.code || "-"}</td>
                <td className="p-3">{p.category}</td>
                <td className="p-3">${p.costPrice.toLocaleString()}</td>
                <td className="p-3">${p.price.toLocaleString()}</td>
                <td className="p-3"><span className={p.stock === 0 ? "text-red-700 font-semibold" : p.stock <= LOW_STOCK ? "text-amber-800 font-semibold" : ""}>{p.stock}</span></td>
                <td className="p-3">{p.active ? "Visible" : "Hidden"}</td>
                <td className="p-3"><div className="flex gap-3 items-center">
                  <Link href={`/admin/products/${p.id}`} className="underline">Edit</Link>
                  <form action={toggleProduct}><input type="hidden" name="id" value={p.id} /><button className="underline">{p.active ? "Hide" : "Show"}</button></form>
                  <form action={deleteProduct}><input type="hidden" name="id" value={p.id} /><ConfirmButton msg="Delete this product for good?" className="underline text-red-700">Delete</ConfirmButton></form>
                </div></td>
              </tr>
            ))}
            {products.length === 0 && <tr><td colSpan={9} className="p-6 text-center">No products found.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
