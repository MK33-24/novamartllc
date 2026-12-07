import Shop from "@/components/Shop";
import { db, toProduct, getCategories } from "@/lib/db";
export const dynamic = "force-dynamic";

const PAGE = 24;

export default async function Home() {
  const [rows, cats, banners] = await Promise.all([
    db.product.findMany({ where: { active: true }, orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: PAGE + 1 }),
    getCategories(),
    db.banner.findMany({ where: { active: true }, orderBy: [{ sortOrder: "asc" }, { id: "desc" }] }),
  ]);
  const noColor = new Set(cats.filter((c) => !c.usesColor).map((c) => c.name));
  return (
    <Shop
      products={rows.slice(0, PAGE).map((r) => toProduct(r, noColor))}
      hasMore={rows.length > PAGE}
      categories={cats.map((c) => c.name)}
      noColorCats={[...noColor]}
      banners={banners}
      catImages={Object.fromEntries(cats.filter((c) => c.image).map((c) => [c.name, c.image]))}
    />
  );
}
