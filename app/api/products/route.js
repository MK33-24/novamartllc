import { NextResponse } from "next/server";
import { db, toProduct, getCategories } from "@/lib/db";

export const dynamic = "force-dynamic";

// GET /api/products?offset=0&limit=24      -> page-wise products
// GET /api/products?ids=1,2,3              -> wishlist er jonno
export async function GET(req) {
  const u = new URL(req.url);
  const cats = await getCategories();
  const noColor = new Set(cats.filter((c) => !c.usesColor).map((c) => c.name));
  const ids = (u.searchParams.get("ids") || "").split(",").map(Number).filter((n) => n > 0).slice(0, 200);
  const offset = Math.max(0, parseInt(u.searchParams.get("offset")) || 0);
  const limit = Math.min(48, Math.max(1, parseInt(u.searchParams.get("limit")) || 24));

  if (ids.length) {
    const rows = await db.product.findMany({ where: { active: true, id: { in: ids } } });
    return NextResponse.json({ items: rows.map((r) => toProduct(r, noColor)), hasMore: false });
  }
  const rows = await db.product.findMany({
    where: { active: true },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    skip: offset,
    take: limit + 1,
  });
  const hasMore = rows.length > limit;
  return NextResponse.json(
    { items: rows.slice(0, limit).map((r) => toProduct(r, noColor)), hasMore },
    { headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=120" } }
  );
}
