import Link from "next/link";
import { getCategories } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import ProductForm from "@/components/admin/ProductForm";

export const dynamic = "force-dynamic";

export default async function NewProduct({ searchParams }) {
  requireAdmin();
  const categories = await getCategories();
  return (
    <>
      <Link href="/admin/products" className="underline text-sm">Back to products</Link>
      <h2 className="font-head text-2xl text-plum my-3">Add new product</h2>
      {searchParams.saved && <p className="mb-3 text-green-800 text-sm">Saved.</p>}
      <ProductForm categories={categories} error={searchParams.error} />
    </>
  );
}
