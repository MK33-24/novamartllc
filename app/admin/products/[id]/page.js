import Link from "next/link";
import { notFound } from "next/navigation";
import { db, getCategories } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import ProductForm from "@/components/admin/ProductForm";

export const dynamic = "force-dynamic";

export default async function EditProduct({ params, searchParams }) {
  requireAdmin();
  const [p, categories] = await Promise.all([db.product.findUnique({ where: { id: Number(params.id) || 0 } }), getCategories()]);
  if (!p) notFound();
  return (
    <>
      <Link href="/admin/products" className="underline text-sm">Back to products</Link>
      <h2 className="font-head text-2xl text-plum my-3">Edit: {p.name}</h2>
      <ProductForm product={p} categories={categories} error={searchParams.error} />
    </>
  );
}
