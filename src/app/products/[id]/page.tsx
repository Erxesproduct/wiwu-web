import React from "react";
import { notFound } from "next/navigation";
import { getAllProducts, getProductById, getRelatedProducts } from "@/lib/catalog";
import { ProductDetailClient } from "@/components/ProductDetailClient";

export function generateStaticParams() {
  return getAllProducts().map((p) => ({ id: String(p.id) }));
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const product = getProductById(Number(id));
  if (!product) notFound();

  const related = getRelatedProducts(product, 4);
  return <ProductDetailClient product={product} related={related} />;
}
