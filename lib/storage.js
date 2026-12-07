import fs from "fs";
import path from "path";

// Supabase Storage e chobi upload. Env na thakle (local dev) public/uploads e save hobe.
const BUCKET = process.env.SUPABASE_BUCKET || "uploads";

export async function saveUpload(buf, fname, contentType = "image/jpeg") {
  const base = (process.env.SUPABASE_URL || "").replace(/\/$/, "");
  const key = process.env.SUPABASE_SERVICE_KEY || "";
  if (base && key) {
    // Notun "sb_secret_" key: shudhu apikey header e. Purono "eyJ..." (JWT) key: Bearer header e-o.
    const headers = { apikey: key, "Content-Type": contentType, "x-upsert": "true" };
    if (key.startsWith("eyJ")) headers.Authorization = `Bearer ${key}`;
    const res = await fetch(`${base}/storage/v1/object/${BUCKET}/${encodeURIComponent(fname)}`, {
      method: "POST",
      headers,
      body: buf,
    });
    if (!res.ok) throw new Error("Image upload failed: " + (await res.text()));
    return `${base}/storage/v1/object/public/${BUCKET}/${encodeURIComponent(fname)}`;
  }
  fs.mkdirSync(path.join(process.cwd(), "public", "uploads"), { recursive: true });
  fs.writeFileSync(path.join(process.cwd(), "public", "uploads", fname), buf);
  return `/uploads/${fname}`;
}
