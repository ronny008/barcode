import type { Metadata } from "next";
import { Suspense } from "react";
import { ProductDetailWorkspace } from "../_components/product-detail-workspace";

export const metadata: Metadata = {
  title: "Product Details | LabelCraft Pro",
  description:
    "View SKU details, production batches, and thermal label preview.",
};

async function ProductDetailLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ProductDetailWorkspace productId={id} />;
}

export default function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F4F6F9]" />}>
      <ProductDetailLoader params={params} />
    </Suspense>
  );
}
