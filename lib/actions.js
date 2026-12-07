"use server";
import fs from "fs";
import path from "path";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath, revalidateTag } from "next/cache";
import { rateLimit, safeEqual } from "@/lib/security";
import { pushOrderStatus, pushToMobile } from "@/lib/push";
import { db } from "@/lib/db";
import { saveUpload } from "@/lib/storage";
import { STATUSES, STOCK_STATUSES, NOTIFY_MESSAGE } from "@/lib/constants";
import { adminToken, requireAdmin } from "@/lib/auth";

const MAX_IMAGES = 5;
const refreshShop = () => { revalidatePath("/"); revalidatePath("/admin"); revalidatePath("/admin/products"); revalidatePath("/admin/inventory"); revalidatePath("/admin/reports"); };

export async function loginAction(formData) {
  const ip = (headers().get("x-forwarded-for") || "local").split(",")[0].trim();
  if (!(await rateLimit("admin-login:" + ip, 10, 15 * 60 * 1000))) redirect("/admin/login?error=1");
  const pw = process.env.ADMIN_PASSWORD || "";
  if (!pw || !safeEqual(String(formData.get("password") || ""), pw)) {
    await new Promise((r) => setTimeout(r, 800));
    redirect("/admin/login?error=1");
  }
  cookies().set("admin", adminToken(), { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 7, secure: process.env.NODE_ENV === "production" });
  redirect("/admin");
}
export async function logoutAction() { cookies().delete("admin"); redirect("/admin/login"); }

/* ---------------- ORDERS ---------------- */
// STOCK ROOL:
//  - Confirmed / Shipped / Delivered hole stock kome (ekbar-i).
//  - Pending / Cancelled hole stock ferot ashe (jodi kombe thake).
//  - Returned hole: "product ferot esheche, bikri-joggo" tick thakle stock ferot ashe, na thakle (nosto/damaged) ashe na.
export async function updateOrderStatus(formData) {
  requireAdmin();
  const id = Number(formData.get("id"));
  const status = String(formData.get("status"));
  const restock = formData.get("restock") === "1";
  if (!STATUSES.includes(status)) return;
  let error = "";
  try {
    await db.$transaction(async (tx) => {
      const o = await tx.order.findUnique({ where: { id }, include: { items: true } });
      if (!o || o.status === status) return;
      const qtyBy = new Map();
      for (const i of o.items) if (i.productId) qtyBy.set(i.productId, (qtyBy.get(i.productId) || 0) + i.qty);
      let deducted = o.stockDeducted;

      if (STOCK_STATUSES.includes(status) && !deducted) {
        const prods = new Map();
        for (const [pid, q] of qtyBy) {
          const p = await tx.product.findUnique({ where: { id: pid } });
          if (!p) continue;
          if (p.stock < q) throw new Error(`"${p.name}" has only ${p.stock} in stock (${q} needed). Please increase the stock from Inventory first.`);
          prods.set(pid, p);
        }
        for (const [pid, q] of qtyBy) if (prods.has(pid)) await tx.product.update({ where: { id: pid }, data: { stock: { decrement: q } } });
        // Ager order e cost 0 thakle ekhon product er cost price boshiye dei
        for (const i of o.items) {
          const p = i.productId && prods.get(i.productId);
          if (p && !i.cost && p.costPrice > 0) await tx.orderItem.update({ where: { id: i.id }, data: { cost: p.costPrice } });
        }
        deducted = true;
      } else if (!STOCK_STATUSES.includes(status) && deducted) {
        if (status !== "Returned" || restock) {
          for (const [pid, q] of qtyBy) await tx.product.updateMany({ where: { id: pid }, data: { stock: { increment: q } } });
        }
        deducted = false;
      }
      const data = { status, stockDeducted: deducted };
      if (status === "Shipped" && !o.shipDate) data.shipDate = new Date(); // shipping date auto
      await tx.order.update({ where: { id }, data });
      // Customer er timeline ar notification
      await tx.orderStatusLog.create({ data: { orderId: id, status } });
      await tx.notification.create({ data: { orderId: id, message: `${NOTIFY_MESSAGE[status]} (Order ${o.orderNo})` } });
    });
  } catch (e) { error = e.message || "Could not update."; }
  revalidatePath("/admin"); revalidatePath("/admin/orders"); revalidatePath(`/admin/orders/${id}`); revalidatePath("/admin/customers"); revalidatePath("/account", "layout"); refreshShop();
  if (!error) await pushOrderStatus(id, status).catch(() => {});
  if (error) redirect(`/admin/orders/${id}?error=${encodeURIComponent(error)}`);
  redirect(`/admin/orders/${id}?saved=1`);
}

// Courier tracking (manually). Save korle customer er order e sathe sathe dekhay.
export async function updateOrderTracking(formData) {
  requireAdmin();
  const id = Number(formData.get("id"));
  const back = (q) => redirect(`/admin/orders/${id}?${q}`);
  const o = await db.order.findUnique({ where: { id } });
  if (!o) return;
  const courierName = String(formData.get("courierName") || "").trim().slice(0, 60);
  const trackingId = String(formData.get("trackingId") || "").trim().slice(0, 80);
  const courierNote = String(formData.get("courierNote") || "").trim().slice(0, 500);
  let trackingUrl = String(formData.get("trackingUrl") || "").trim().slice(0, 500);
  if (trackingUrl) {
    if (!/^https?:\/\//i.test(trackingUrl)) trackingUrl = "https://" + trackingUrl;
    try { const u = new URL(trackingUrl); if (!["http:", "https:"].includes(u.protocol)) throw 0; } catch { back("error=" + encodeURIComponent("Invalid tracking URL. Example: https://steadfast.com.bd/t/ABC123")); }
  }
  const sd = String(formData.get("shipDate") || "");
  const shipDate = /^\d{4}-\d{2}-\d{2}$/.test(sd) ? new Date(`${sd}T00:00:00+06:00`) : null;
  const changed = courierName !== o.courierName || trackingId !== o.trackingId || trackingUrl !== o.trackingUrl;
  const had = !!(o.trackingId || o.trackingUrl);
  await db.order.update({ where: { id }, data: { courierName, trackingId, trackingUrl, courierNote, shipDate } });
  if (changed && (trackingId || trackingUrl)) {
    await db.notification.create({ data: { orderId: id, message: `${had ? "Your parcel tracking information has been updated." : "Your parcel tracking information is now available."} (Order ${o.orderNo})` } });
  }
  if (changed && (trackingId || trackingUrl)) await pushToMobile(o.mobile, "Nova Mart", "Your parcel tracking information is available. Open My Orders.").catch(() => {});
  revalidatePath(`/admin/orders/${id}`); revalidatePath("/account", "layout");
  redirect(`/admin/orders/${id}?saved=1`);
}

// Discount, courier, packaging, onno kharcha. Discount dile customer er total o bodle jay.
export async function updateOrderCosts(formData) {
  requireAdmin();
  const id = Number(formData.get("id"));
  const n = (k) => Math.max(0, parseInt(formData.get(k)) || 0);
  const o = await db.order.findUnique({ where: { id }, include: { items: true } });
  if (!o) return;
  const gross = o.items.reduce((s, i) => s + i.price * i.qty, 0);
  const discount = Math.min(n("discount"), gross);
  await db.order.update({ where: { id }, data: { discount, total: gross - discount, courierCost: n("courierCost"), packagingCost: n("packagingCost"), otherExpense: n("otherExpense") } });
  revalidatePath(`/admin/orders/${id}`); refreshShop(); revalidatePath("/admin/orders"); revalidatePath("/admin/customers");
  redirect(`/admin/orders/${id}?saved=1`);
}

/* ---------------- PRODUCTS ---------------- */
export async function saveProduct(formData) {
  requireAdmin();
  const id = Number(formData.get("id")) || null;
  const back = id ? `/admin/products/${id}` : "/admin/products/new";
  const fail = (m) => redirect(`${back}?error=${encodeURIComponent(m)}`);
  const name = String(formData.get("name") || "").trim();
  const category = String(formData.get("category") || "").trim();
  const price = parseInt(formData.get("price"));
  const stock = parseInt(formData.get("stock"));
  const sizes = [...new Set([...formData.getAll("sizes"), ...String(formData.get("customSizes") || "").split(",").map((x) => x.trim()).filter((x) => x && x.length <= 20).slice(0, 15)])];
  const kind = formData.get("kind") === "Combo" ? "Combo" : "Single";
  const cat = category ? await db.category.findUnique({ where: { name: category } }) : null;
  const noColor = !!cat && !cat.usesColor; // color lage na emon category te color save hoy na
  const colors = noColor ? [] : formData.getAll("colors");
  const colorNames = String(formData.get("colorNames") || "").split(",").map((x) => x.trim()).filter(Boolean).slice(0, 15).join(",");
  const sizeNote = String(formData.get("sizeNote") || "").trim().slice(0, 40);
  if (!name || !price || price < 1 || !category || (!sizes.length && !sizeNote)) fail("Enter name, category, price and size (checkbox or Size note).");
  if (!noColor && !colors.length && !colorNames) fail("Select at least one color or enter a custom color.");
  if (isNaN(stock) || stock < 0) fail("Stock must be 0 or more.");
  const costPrice = parseInt(formData.get("costPrice")) || 0;
  if (costPrice < 0) fail("Cost price must be 0 or more.");
  const comboItems = kind === "Combo"
    ? String(formData.get("comboItems") || "").split(/\r?\n/).map((x) => x.trim()).filter(Boolean).slice(0, 12).join("|")
    : "";
  if (kind === "Combo" && !comboItems) fail("For a combo, list what it includes (one item per line).");

  const data = {
    name, category, price, stock, costPrice, kind, comboItems,
    code: String(formData.get("code") || "").trim().slice(0, 30),
    material: String(formData.get("material") || "").trim().slice(0, 60),
    usage: String(formData.get("usage") || "").trim().slice(0, 120),
    freeDelivery: formData.get("freeDelivery") === "on",
    video: String(formData.get("videoUrl") || "").trim().slice(0, 500),
    colorImages: String(formData.get("colorImages") || "").split("\n").map((l) => l.trim()).filter((l) => l.includes("|")).slice(0, 60).join("\n"),
    oldPrice: parseInt(formData.get("oldPrice")) || null,
    colors: colors.join(","), sizes: sizes.join(","), colorNames, sizeNote,
    description: String(formData.get("description") || "").trim(),
  };

  // Chobi: ager chobi (jegulo remove kora hoyni) + notun chobi
  const existing = id ? await db.product.findUnique({ where: { id } }) : null;
  let list = existing ? (existing.images || "").split(",").filter(Boolean) : [];
  if (existing && !list.length && existing.image) list = [existing.image];
  const removed = formData.getAll("removeImages").map(String);
  list = list.filter((u) => !removed.includes(u));
  const files = formData.getAll("images").filter((f) => f && f.size > 0);
  if (list.length + files.length > MAX_IMAGES) fail(`Maximum ${MAX_IMAGES} images per product.`);
  let n = 0;
  for (const file of files) {
    const ext = path.extname(file.name).toLowerCase();
    if (![".jpg", ".jpeg", ".png", ".webp"].includes(ext) || file.size > 4 * 1024 * 1024) fail("Each image must be JPG, PNG or WEBP and under 4 MB.");
    const fname = `${Date.now()}-${n++}${ext}`;
    list.push(await saveUpload(Buffer.from(await file.arrayBuffer()), fname, file.type || "image/jpeg"));
  }
  data.images = list.join(",");
  data.image = list[0] || null;

  if (id) await db.product.update({ where: { id }, data });
  else await db.product.create({ data: { ...data, hue: Math.floor(Math.random() * 360) } });
  refreshShop();
  redirect("/admin/products?saved=1");
}
export async function deleteProduct(formData) {
  requireAdmin();
  await db.product.delete({ where: { id: Number(formData.get("id")) } });
  refreshShop();
}
export async function toggleProduct(formData) {
  requireAdmin();
  const id = Number(formData.get("id"));
  const p = await db.product.findUnique({ where: { id } });
  if (p) await db.product.update({ where: { id }, data: { active: !p.active } });
  refreshShop();
}

/* ---------------- INVENTORY ---------------- */
export async function updateStock(formData) {
  requireAdmin();
  const id = Number(formData.get("id"));
  const stock = parseInt(formData.get("stock"));
  if (isNaN(stock) || stock < 0) return;
  await db.product.update({ where: { id }, data: { stock } });
  refreshShop();
}

/* ---------------- CATEGORIES ---------------- */
export async function saveCategory(formData) {
  requireAdmin();
  const id = Number(formData.get("id")) || null;
  const name = String(formData.get("name") || "").trim().slice(0, 30);
  const sortOrder = parseInt(formData.get("sortOrder")) || 0;
  const usesColor = formData.get("usesColor") === "on";
  // Category picture (optional): notun upload hole replace hobe, na hole ager ta thakbe
  const pic = formData.get("image");
  let image;
  if (pic && pic.size) {
    const ext = path.extname(pic.name).toLowerCase();
    if (![".jpg", ".jpeg", ".png", ".webp"].includes(ext) || pic.size > 4 * 1024 * 1024) fail("Image must be JPG, PNG or WEBP, under 4 MB.");
    const fname = `cat-${Date.now()}${ext}`;
    image = await saveUpload(Buffer.from(await pic.arrayBuffer()), fname, pic.type || "image/jpeg");
  }
  const fail = (m) => redirect(`/admin/categories?error=${encodeURIComponent(m)}`);
  if (!name) fail("Enter a category name.");
  const same = await db.category.findUnique({ where: { name } });
  if (same && same.id !== id) fail(`"${name}" already exists.`);
  if (id) {
    const old = await db.category.findUnique({ where: { id } });
    if (!old) fail("Category not found.");
    await db.$transaction([
      db.category.update({ where: { id }, data: { name, sortOrder, usesColor, ...(image ? { image } : {}) } }),
      db.product.updateMany({ where: { category: old.name }, data: { category: name } }),
    ]);
  } else {
    await db.category.create({ data: { name, sortOrder, usesColor, image: image || "" } });
  }
  refreshShop(); revalidatePath("/admin/categories"); revalidateTag("categories");
  redirect("/admin/categories?saved=1");
}
export async function deleteCategory(formData) {
  requireAdmin();
  const id = Number(formData.get("id"));
  const c = await db.category.findUnique({ where: { id } });
  if (!c) return;
  const used = await db.product.count({ where: { category: c.name } });
  if (used > 0) redirect(`/admin/categories?error=${encodeURIComponent(`"${c.name}" has ${used} product(s). Move them to another category first, then delete.`)}`);
  await db.category.delete({ where: { id } });
  refreshShop(); revalidatePath("/admin/categories"); revalidateTag("categories");
  redirect("/admin/categories?saved=1");
}

/* ---------------- BANNERS (homepage slider) ---------------- */
export async function saveBanner(formData) {
  requireAdmin();
  const fail = (m) => redirect(`/admin/banners?error=${encodeURIComponent(m)}`);
  const t = (k, max) => String(formData.get(k) || "").trim().slice(0, max);
  const file = formData.get("image");
  const title = t("title", 120);
  if (!file || !file.size) fail("Please select a banner image.");
  if (!title) fail("Please enter a banner title.");
  const ext = path.extname(file.name).toLowerCase();
  if (![".jpg", ".jpeg", ".png", ".webp"].includes(ext) || file.size > 4 * 1024 * 1024) fail("Image must be JPG, PNG or WEBP, under 4 MB.");
  const fname = `banner-${Date.now()}${ext}`;
  await db.banner.create({ data: {
    image: await saveUpload(Buffer.from(await file.arrayBuffer()), fname, file.type || "image/jpeg"), title, label: t("label", 40), subtitle: t("subtitle", 200),
    btn1Text: t("btn1Text", 30), btn1Link: t("btn1Link", 200), btn2Text: t("btn2Text", 30), btn2Link: t("btn2Link", 200),
    sortOrder: parseInt(formData.get("sortOrder")) || 0, active: true,
  } });
  revalidatePath("/"); revalidatePath("/admin/banners");
  redirect("/admin/banners?saved=1");
}
export async function toggleBanner(formData) {
  requireAdmin();
  const id = Number(formData.get("id"));
  const b = await db.banner.findUnique({ where: { id } });
  if (b) await db.banner.update({ where: { id }, data: { active: !b.active } });
  revalidatePath("/"); revalidatePath("/admin/banners");
}
export async function deleteBanner(formData) {
  requireAdmin();
  await db.banner.delete({ where: { id: Number(formData.get("id")) } });
  revalidatePath("/"); revalidatePath("/admin/banners");
}

/* ---------------- SITE SETTINGS (logo, favicon) ---------------- */
async function storeSetting(key, formData, exts, maxMB) {
  const f = formData.get("file");
  if (!f || !f.size) return `/admin/settings?error=${encodeURIComponent("Please select a file.")}`;
  const ext = path.extname(f.name).toLowerCase();
  if (!exts.includes(ext) || f.size > maxMB * 1024 * 1024) return `/admin/settings?error=${encodeURIComponent(`File must be ${exts.join(", ")} and under ${maxMB} MB.`)}`;
  const fname = `${key}-${Date.now()}${ext}`;
  const url = await saveUpload(Buffer.from(await f.arrayBuffer()), fname, f.type || "image/png");
  await db.siteSetting.upsert({ where: { key }, update: { value: url }, create: { key, value: url } });
  revalidatePath("/", "layout"); revalidatePath("/admin/settings"); revalidateTag("settings");
  return "/admin/settings?saved=1";
}
export async function saveLogo(formData) {
  requireAdmin();
  redirect(await storeSetting("logo", formData, [".png", ".jpg", ".jpeg", ".webp"], 2));
}
export async function saveFavicon(formData) {
  requireAdmin();
  redirect(await storeSetting("favicon", formData, [".png", ".ico", ".svg", ".jpg", ".jpeg", ".webp"], 1));
}
export async function removeSetting(formData) {
  requireAdmin();
  const key = String(formData.get("key"));
  if (!["logo", "favicon"].includes(key)) return;
  await db.siteSetting.deleteMany({ where: { key } });
  revalidatePath("/", "layout"); revalidatePath("/admin/settings"); revalidateTag("settings");
  redirect("/admin/settings?saved=1");
}

/* ---------------- PRODUCT VIDEO (direct browser upload to Supabase) ---------------- */
export async function getVideoUploadUrl(fileName, contentType) {
  requireAdmin();
  const base = (process.env.SUPABASE_URL || "").replace(/\/$/, "");
  const key = process.env.SUPABASE_SERVICE_KEY || "";
  const bucket = process.env.SUPABASE_BUCKET || "uploads";
  const ext = path.extname(String(fileName)).toLowerCase();
  if (![".mp4", ".webm", ".mov"].includes(ext)) throw new Error("Video must be MP4, WEBM or MOV.");
  if (!base || !key) throw new Error("Supabase storage is not configured.");
  const name = `video-${Date.now()}${ext}`;
  const headers = { apikey: key, "Content-Type": "application/json" };
  if (key.startsWith("eyJ")) headers.Authorization = `Bearer ${key}`;
  const res = await fetch(`${base}/storage/v1/object/upload/sign/${bucket}/${name}`, { method: "POST", headers, body: "{}" });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.url) throw new Error("Could not prepare upload: " + (data.message || res.status));
  return {
    uploadUrl: `${base}/storage/v1${data.url}`,
    publicUrl: `${base}/storage/v1/object/public/${bucket}/${name}`,
    contentType: contentType || "video/mp4",
  };
}

/* ---------------- SITE TEXT (footer, contact, social, payment) ---------------- */
const SITE_KEYS = ["footerTitle", "phone", "email", "whatsappLink", "facebookLink", "tiktokLink", "factoryAddress", "officeAddress", "deliveryNote", "bkashNumber", "nagadNumber", "sendMoneyNote", "socials"];
export async function saveSiteText(formData) {
  requireAdmin();
  for (const k of SITE_KEYS) {
    const v = String(formData.get(k) ?? "").trim().slice(0, k === "socials" ? 1500 : 400);
    await db.siteSetting.upsert({ where: { key: k }, update: { value: v }, create: { key: k, value: v } });
  }
  revalidatePath("/", "layout"); revalidatePath("/admin/settings"); revalidateTag("settings");
  redirect("/admin/settings?saved=1");
}

/* ---------------- PAYMENT RECEIVED (admin confirm + customer notify) ---------------- */
export async function markPaymentReceived(formData) {
  requireAdmin();
  const id = Number(formData.get("id"));
  const amount = Math.max(0, parseInt(formData.get("amount")) || 0);
  const o = await db.order.findUnique({ where: { id } });
  if (!o) return;
  await db.order.update({ where: { id }, data: { amountPaid: amount } });
  const msg = amount >= o.total
    ? `Payment complete: $${amount} received for Order ${o.orderNo}. Thank you!`
    : `Payment received: $${amount} for Order ${o.orderNo}. Balance $${Math.max(0, o.total - amount)}.`;
  await db.notification.create({ data: { orderId: id, message: msg } });
  await pushToMobile(o.mobile, "Nova Mart", msg).catch(() => {});
  revalidatePath(`/admin/orders/${id}`); revalidatePath("/account", "layout");
  redirect(`/admin/orders/${id}?saved=1`);
}

/* ---------------- COLOR IMAGE (direct browser upload) ---------------- */
export async function getImageUploadUrl(fileName, contentType) {
  requireAdmin();
  const base = (process.env.SUPABASE_URL || "").replace(/\/$/, "");
  const key = process.env.SUPABASE_SERVICE_KEY || "";
  const bucket = process.env.SUPABASE_BUCKET || "uploads";
  const ext = path.extname(String(fileName)).toLowerCase();
  if (![".jpg", ".jpeg", ".png", ".webp"].includes(ext)) throw new Error("Image must be JPG, PNG or WEBP.");
  if (!base || !key) throw new Error("Supabase storage is not configured.");
  const name = `color-${Date.now()}${ext}`;
  const headers = { apikey: key, "Content-Type": "application/json" };
  if (key.startsWith("eyJ")) headers.Authorization = `Bearer ${key}`;
  const res = await fetch(`${base}/storage/v1/object/upload/sign/${bucket}/${name}`, { method: "POST", headers, body: "{}" });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.url) throw new Error("Could not prepare upload: " + (data.message || res.status));
  return {
    uploadUrl: `${base}/storage/v1${data.url}`,
    publicUrl: `${base}/storage/v1/object/public/${bucket}/${name}`,
    contentType: contentType || "image/jpeg",
  };
}
