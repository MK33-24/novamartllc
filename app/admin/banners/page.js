import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { saveBanner, deleteBanner, toggleBanner } from "@/lib/actions";
import ConfirmButton from "@/components/admin/ConfirmButton";

export const dynamic = "force-dynamic";
const inp = "w-full border border-line rounded-md px-3 py-2 bg-white";

export default async function Banners({ searchParams }) {
  requireAdmin();
  const list = await db.banner.findMany({ orderBy: [{ sortOrder: "asc" }, { id: "desc" }] });
  return (
    <>
      <h2 className="font-head text-2xl text-plum mb-3">Banners (homepage slider)</h2>
      {searchParams.saved && <p className="mb-3 text-green-800 text-sm">Banner saved. Check the homepage.</p>}
      {searchParams.error && <p className="mb-3 text-red-700 text-sm">{searchParams.error}</p>}
      <form action={saveBanner} className="bg-white border border-line rounded-xl p-4 sm:p-6 grid gap-4 sm:grid-cols-2">
        <label className="block text-sm sm:col-span-2">Banner image (1600 x 500 px recommended, JPG/PNG/WEBP, under 4 MB)
          <input type="file" name="image" required accept="image/png,image/jpeg,image/webp" className={inp} />
        </label>
        <label className="block text-sm">Small label (e.g. LIVE NOW)<input name="label" maxLength={40} placeholder="LIVE NOW" className={inp} /></label>
        <label className="block text-sm">Title (main heading)<input name="title" required maxLength={120} placeholder="Big deals, easy shopping" className={inp} /></label>
        <label className="block text-sm sm:col-span-2">Subtitle<textarea name="subtitle" rows={2} maxLength={200} placeholder="Shop smart tech finds..." className={inp} /></label>
        <label className="block text-sm">Button 1 text<input name="btn1Text" maxLength={30} placeholder="See Promotions" className={inp} /></label>
        <label className="block text-sm">Button 1 link<input name="btn1Link" maxLength={200} placeholder="#shop" className={inp} /></label>
        <label className="block text-sm">Button 2 text<input name="btn2Text" maxLength={30} placeholder="How to order" className={inp} /></label>
        <label className="block text-sm">Button 2 link<input name="btn2Link" maxLength={200} placeholder="#" className={inp} /></label>
        <label className="block text-sm">Order (smaller number shows first)<input name="sortOrder" type="number" defaultValue={list.length + 1} className={inp} /></label>
        <button className="sm:col-span-2 bg-plum text-white rounded-md py-3 font-medium">Add banner</button>
      </form>

      <div className="grid gap-4 mt-6 sm:grid-cols-2">
        {list.map((b) => (
          <div key={b.id} className="bg-white border border-line rounded-xl overflow-hidden">
            <img src={b.image} alt="" className="w-full h-40 object-cover" />
            <div className="p-4 text-sm space-y-1">
              <p className="font-semibold">{b.title}</p>
              <p className="text-ink/60">Serial {b.sortOrder} · {b.active ? "Visible" : "Hidden"}</p>
              <div className="flex gap-4 pt-2">
                <form action={toggleBanner}><input type="hidden" name="id" value={b.id} /><button className="underline">{b.active ? "Hide" : "Show"}</button></form>
                <form action={deleteBanner}><input type="hidden" name="id" value={b.id} /><ConfirmButton msg="Delete this banner?" className="underline text-red-700">Delete</ConfirmButton></form>
              </div>
            </div>
          </div>
        ))}
        {list.length === 0 && <p className="sm:col-span-2 p-6 text-center bg-white border border-line rounded-xl">No banners yet. Add one above. Without banners the shop shows the default one.</p>}
      </div>
    </>
  );
}
