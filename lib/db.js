import { unstable_cache } from "next/cache";
import { PrismaClient } from "@prisma/client";
const g = globalThis;
export const db = g.prismaClient || new PrismaClient();
if (process.env.NODE_ENV !== "production") g.prismaClient = db;

const NEW_DAYS = 14;
// noColor: jei category gulo te color lage na (jemon Hijab)
export const toProduct = (p, noColor = new Set()) => {
  const images = (p.images || "").split(",").filter(Boolean);
  if (!images.length && p.image) images.push(p.image);
  return {
    id: p.id, name: p.name, category: p.category, price: p.price, oldPrice: p.oldPrice ?? undefined,
    colors: [...new Set([
      ...(noColor.has(p.category) ? [] : p.colors.split(",").filter(Boolean)),
      ...(p.colorNames || "").split(",").map((x) => x.trim()).filter(Boolean),
    ])],
    sizes: p.sizes.split(",").filter(Boolean),
    desc: p.description, image: images[0] ?? undefined, images, hue: p.hue, rating: p.rating, reviews: p.reviews, stock: p.stock,
    code: p.code, material: p.material, usage: p.usage, kind: p.kind, freeDelivery: !!p.freeDelivery, video: p.video || "",
    colorImages: Object.fromEntries((p.colorImages || "").split("\n").map((l) => l.split("|").map((x) => x.trim())).filter((x) => x[0] && x[1])),
    combo: (p.comboItems || "").split("|").filter(Boolean),
    colorNames: (p.colorNames || "").split(",").map((x) => x.trim()).filter(Boolean),
    sizeNote: p.sizeNote || "",
    isNew: Date.now() - new Date(p.createdAt).getTime() < NEW_DAYS * 86400000,
  };
};

import { cache } from "react";
export const getCategories = unstable_cache(
  async () => db.category.findMany({ orderBy: [{ sortOrder: "asc" }, { id: "asc" }] }),
  ["categories"],
  { tags: ["categories"] }
);

// Store (Mountain time) onujayi tarikh (YYYY-MM-DD)
export const storeDay = (d) => new Date(d).toLocaleDateString("en-CA", { timeZone: "America/Denver" });
export const fmtDate = (d) => new Date(d).toLocaleString("en-GB", { timeZone: "America/Denver" });
