export type ProductStockStatus = "Near Expiry" | "In Stock" | "Low Stock";

export interface CatalogProduct {
  id: string;
  name: string;
  sku: string;
  weight: string;
  category: string;
  barcode: string;
  hsnGst: string;
  mrp: string;
  units: number;
  batchCount: number;
  status: ProductStockStatus;
  template: string;
  isVeg: boolean;
}

export const INITIAL_CATALOG_PRODUCTS: CatalogProduct[] = [];
