"use client";
import { useState } from "react";
import { saveProduct, getVideoUploadUrl, getImageUploadUrl } from "@/lib/actions";
import { COLORS, SIZES } from "@/lib/products";

const inp = "w-full border border-line rounded-md px-3 py-2";
// DB format: "Color|url" prottek line e
const parseColorImages = (raw) => (raw || "").split("\n").map((l) => l.split("|").map((x) => x.trim())).filter((x) => x[0] && x[1]).map(([name, url]) => ({ name, url }));
export default function ProductForm({ product, categories = [], error }) {
  const p = product;
  const [cat, setCat] = useState(p?.category || categories[0]?.name || "");
  const [kind, setKind] = useState(p?.kind || "Single");
  const [videoUrl, setVideoUrl] = useState(p?.video || "");
  const [vidMsg, setVidMsg] = useState("");
  const [colorImgs, setColorImgs] = useState(parseColorImages(p?.colorImages));
  const [pickColor, setPickColor] = useState("");
  const usesColor = categories.find((c) => c.name === cat)?.usesColor ?? true;
  const uploadVideo = async (file) => {
    if (!file) return;
    if (file.size > 30 * 1024 * 1024) return setVidMsg("Video 30 MB er kom hote hobe.");
    setVidMsg("Uploading video...");
    try {
      const { uploadUrl, publicUrl, contentType } = await getVideoUploadUrl(file.name, file.type);
      const res = await fetch(uploadUrl, { method: "PUT", headers: { "Content-Type": contentType }, body: file });
      if (!res.ok) throw new Error("upload failed (" + res.status + ")");
      setVideoUrl(publicUrl);
      setVidMsg("Video uploaded. Ekhon Save/Add korun.");
    } catch (e) {
      setVidMsg("Upload failed: " + (e.message || "try again"));
    }
  };
  const uploadColorImage = async (file) => {
    if (!file) return;
    if (!pickColor) return setVidMsg("Age color select korun, tarpor chobi din.");
    if (file.size > 4 * 1024 * 1024) return setVidMsg("Chobi 4 MB er kom hote hobe.");
    setVidMsg("Uploading color image...");
    try {
      const { uploadUrl, publicUrl, contentType } = await getImageUploadUrl(file.name, file.type);
      const res = await fetch(uploadUrl, { method: "PUT", headers: { "Content-Type": contentType }, body: file });
      if (!res.ok) throw new Error("upload failed (" + res.status + ")");
      setColorImgs((prev) => [...prev.filter((x) => x.name !== pickColor), { name: pickColor, url: publicUrl }]);
      setVidMsg("Color image added. Save korte bhulben na.");
    } catch (e) {
      setVidMsg("Upload failed: " + (e.message || "try again"));
    }
  };
  let imgs = (p?.images || "").split(",").filter(Boolean);
  if (p && !imgs.length && p.image) imgs = [p.image];
  return (
    <form action={saveProduct} className="bg-white border border-line rounded-xl p-4 sm:p-6 grid gap-4 sm:grid-cols-2">
      {p && <input type="hidden" name="id" value={p.id} />}
      {error && <p className="sm:col-span-2 text-red-700 text-sm">{error}</p>}

      <label className="block text-sm">Product type
        <select name="kind" value={kind} onChange={(e) => setKind(e.target.value)} className={inp}>
          <option value="Single">Single (one product)</option>
          <option value="Combo">Combo (several items together)</option>
        </select>
      </label>
      <label className="block text-sm">Product code (e.g. EZ-L88)<input name="code" maxLength={30} defaultValue={p?.code} className={inp} /></label>
      <label className="block text-sm">Product name<input name="name" required defaultValue={p?.name} className={inp} /></label>
      <label className="block text-sm">Category
        <select name="category" value={cat} onChange={(e) => setCat(e.target.value)} className={inp}>
          {categories.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
          {p && !categories.some((c) => c.name === p.category) && <option value={p.category}>{p.category}</option>}
        </select>
        {categories.length === 0 && <span className="text-red-700">Add a category on the Categories page first.</span>}
      </label>
      <label className="block text-sm">Price (Tk)<input name="price" type="number" min="1" required defaultValue={p?.price} className={inp} /></label>
      <label className="block text-sm">Old price (Tk, to show discount, optional)<input name="oldPrice" type="number" min="1" defaultValue={p?.oldPrice ?? ""} className={inp} /></label>
      <label className="block text-sm">Purchase cost (Tk)<input name="costPrice" type="number" min="0" defaultValue={p?.costPrice ?? 0} className={inp} /></label>
      <label className="block text-sm">Stock<input name="stock" type="number" min="0" required defaultValue={p?.stock ?? 10} className={inp} /></label>
      <label className="block text-sm">Material (e.g. Smoothie Cotton)<input name="material" maxLength={60} defaultValue={p?.material} className={inp} /></label>
      <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" name="freeDelivery" defaultChecked={p?.freeDelivery} /> Free delivery (ei product e delivery charge lagbe na)</label>
      <label className="block text-sm">Usages (comma diye: Casual Wear, Party Wear)<input name="usage" maxLength={120} defaultValue={p?.usage} className={inp} /></label>
      <label className="block text-sm">Size note (e.g. 180/85 cm, replaces the Sizes checkboxes)<input name="sizeNote" maxLength={40} defaultValue={p?.sizeNote} className={inp} /></label>

      <fieldset className="text-sm"><legend className="mb-1">Colors{usesColor ? "" : " (this category has no color swatches, names only)"}</legend>
        {usesColor && (
          <div className="flex flex-wrap gap-3 mb-2">{Object.entries(COLORS).map(([n, hex]) => (
            <label key={n} className="flex items-center gap-1"><input type="checkbox" name="colors" value={n} defaultChecked={p?.colors.split(",").includes(n)} /><span className="w-4 h-4 rounded-full inline-block border border-line" style={{ background: hex }} />{n}</label>
          ))}</div>
        )}
        <input name="colorNames" maxLength={300} placeholder="Custom color (comma diye: Sky Blue, Silver Ash, Off White)" defaultValue={p?.colorNames} className={inp} />
      </fieldset>
      <fieldset className="sm:col-span-2 text-sm"><legend className="mb-1">Color images (quick view e color click korle oi chobi dekhabe)</legend>
        <div className="flex flex-wrap items-center gap-2">
          <select value={pickColor} onChange={(e) => setPickColor(e.target.value)} className="rounded-md border border-line px-3 py-2">
            <option value="">Select color</option>
            {Object.keys(COLORS).map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
          <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => uploadColorImage(e.target.files?.[0])} className="text-sm" />
        </div>
        <div className="mt-2 flex flex-wrap gap-3">
          {colorImgs.map((x) => (
            <div key={x.name} className="text-center">
              <img src={x.url} alt={x.name} className="h-20 w-16 rounded border border-line object-cover" />
              <p className="text-xs">{x.name}</p>
              <button type="button" onClick={() => setColorImgs((prev) => prev.filter((y) => y.name !== x.name))} className="text-xs text-red-700 underline">Remove</button>
            </div>
          ))}
        </div>
        <input type="hidden" name="colorImages" value={colorImgs.map((x) => `${x.name}|${x.url}`).join("\n")} />
      </fieldset>
      <fieldset className="text-sm"><legend className="mb-1">Storage / variant</legend>
        <div className="flex flex-wrap gap-3">{SIZES.map((s) => <label key={s} className="flex items-center gap-1"><input type="checkbox" name="sizes" value={s} defaultChecked={p?.sizes.split(",").includes(s)} />{s}</label>)}</div>
        <input name="customSizes" maxLength={200} placeholder="Custom size (comma diye: 60, 180/85 cm, XL)" defaultValue={(p?.sizes || "").split(",").filter((s) => s && !SIZES.includes(s)).join(", ")} className={`${inp} mt-2`} />
      </fieldset>

      {kind === "Combo" && (
        <label className="block text-sm sm:col-span-2">What the combo includes (one item per line)
          <textarea name="comboItems" rows={4} defaultValue={(p?.combo || []).join("\n")} placeholder={"Phone (Black)\nCharger (White)"} className={inp} />
        </label>
      )}
      <label className="block text-sm sm:col-span-2">Description<textarea name="description" rows={3} defaultValue={p?.description} className={inp} /></label>
      {imgs.length > 0 && (
        <fieldset className="sm:col-span-2 text-sm"><legend className="mb-1">Current images (tick to remove)</legend>
          <div className="flex flex-wrap gap-3">{imgs.map((u) => (
            <label key={u} className="block text-center"><img src={u} alt="" className="w-16 h-20 object-cover rounded border border-line" /><input type="checkbox" name="removeImages" value={u} /> Remove</label>
          ))}</div>
        </fieldset>
      )}
      <label className="block text-sm sm:col-span-2">Add images (max 5, JPG/PNG/WEBP, each under 4 MB)<input type="file" name="images" multiple accept="image/png,image/jpeg,image/webp" className={inp} /></label>
      <div className="sm:col-span-2 text-sm">
        <p className="mb-1 font-medium">Product video (optional, MP4/WEBM, 30 MB er kom)</p>
        {videoUrl && <video src={videoUrl} controls playsInline className="mb-2 h-40 rounded-md bg-black" />}
        <div className="flex flex-wrap items-center gap-3">
          <input type="file" accept="video/mp4,video/webm,video/quicktime" onChange={(e) => uploadVideo(e.target.files?.[0])} className="text-sm" />
          {videoUrl && <button type="button" onClick={() => { setVideoUrl(""); setVidMsg("Video removed. Save korle ei product theke video chole jabe."); }} className="underline text-red-700">Remove video</button>}
        </div>
        {vidMsg && <p className="mt-1 text-xs text-ink/70">{vidMsg}</p>}
        <input type="hidden" name="videoUrl" value={videoUrl} />
      </div>
      <button className="sm:col-span-2 bg-plum text-white rounded-md py-3 font-medium">{p ? "Save changes" : "Add product"}</button>
    </form>
  );
}
