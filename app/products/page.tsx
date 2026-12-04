import type { Metadata } from "next";
import { ProductsWorkspace } from "./_components/products-workspace";

export const metadata: Metadata = {
  title: "Products | LabelCraft Pro",
  description:
    "Manage SKUs, EAN-13 barcodes, HSN/GST, and batch stock for thermal label printing.",
};

export default function ProductsPage() {
  return <ProductsWorkspace />;
}
