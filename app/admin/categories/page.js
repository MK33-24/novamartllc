import { db, getCategories } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { saveCategory, deleteCategory } from "@/lib/actions";
import ConfirmButton from "@/components/admin/ConfirmButton";

export const dynamic = "force-dynamic";
const inp = "border border-line rounded-md px-3 py-2";

export default async function Categories({ searchParams }) {
  requireAdmin();
  const [cats, counts] = await Promise.all([getCategories(), db.product.groupBy({ by: ["category"], _count: true })]);
  const n = Object.fromEntries(counts.map((c) => [c.category, c._count]));
  return (
    <>
      <h2 className="font-head text-2xl text-plum mb-3">Categories</h2>
      {searchParams.saved && <p className="mb-3 text-green-800 text-sm">Saved.</p>}
      {searchParams.error && <p className="mb-3 text-red-700 text-sm">{searchParams.error}</p>}
      <form action={saveCategory} encType="multipart/form-data" className="bg-white border border-line rounded-xl p-4 flex flex-wrap items-end gap-3">
        <label className="text-sm">New category name<input name="name" required maxLength={30} placeholder="e.g. Niqab" className={`${inp} block mt-1`} /></label>
        <label className="text-sm">Picture (optional, shown on the shop tile)<input type="file" name="image" accept="image/png,image/jpeg,image/webp" className="block mt-1 text-sm" /></label>
        <label className="text-sm">Serial (1, 2, 3...)<input name="sortOrder" type="number" defaultValue={cats.length + 1} className={`${inp} block mt-1 w-28`} /></label>
        <label className="text-sm flex items-center gap-2 pb-2"><input type="checkbox" name="usesColor" defaultChecked /> Needs color</label>
        <button className="bg-plum text-white rounded-md px-5 py-2">Add category</button>
      </form>
      <div className="bg-white border border-line rounded-xl mt-6 divide-y divide-line">
        {cats.length === 0 && <p className="p-6 text-center">No categories yet. Add one above.</p>}
        {cats.map((c) => (
          <div key={c.id} className="p-3 flex flex-wrap items-center gap-3">
            <form action={saveCategory} encType="multipart/form-data" className="flex flex-wrap items-center gap-2 flex-1">
              <input type="hidden" name="id" value={c.id} />
              <input name="name" defaultValue={c.name} required maxLength={30} className={`${inp} w-48`} aria-label="Category name" />
              <input name="sortOrder" type="number" defaultValue={c.sortOrder} className={`${inp} w-20`} aria-label="Serial" />
              {c.image && <img src={c.image} alt="" className="w-10 h-10 object-cover rounded" />}
              <input type="file" name="image" accept="image/png,image/jpeg,image/webp" className="text-sm w-44" aria-label="Picture" />
              <label className="text-sm flex items-center gap-1"><input type="checkbox" name="usesColor" defaultChecked={c.usesColor} /> Needs color</label>
              <button className="underline text-sm">Save</button>
              <span className="text-sm text-ink/60">{n[c.name] || 0} products</span>
            </form>
            <form action={deleteCategory}><input type="hidden" name="id" value={c.id} /><ConfirmButton msg="Delete this category?" className="underline text-red-700 text-sm">Delete</ConfirmButton></form>
          </div>
        ))}
      </div>
      <p className="text-sm text-ink/60 mt-3">Renaming a category also updates all its products. A category that still has products cannot be deleted.</p>
    </>
  );
}
