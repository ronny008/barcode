"use client";

import React, { useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Printer,
  Trash2,
  Menu,
  X,
  Package,
  RefreshCw,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  NavSection,
  QuickPrintSidebar,
} from "@/app/quick-print/_components/sidebar";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  COMPANY_INFO,
  PRODUCTS as QUICK_PRINT_DEFAULTS,
} from "@/app/quick-print/_components/data";
import { Ean13Barcode } from "@/app/quick-print/_components/ean13-barcode";
import {
  getCatalogSnapshot,
  removeQuickPrintBySkus,
  saveCatalogProducts,
  subscribeProducts,
  upsertQuickPrintFromCatalog,
} from "@/lib/product-store";
import { INITIAL_CATALOG_PRODUCTS } from "./products-data";
import { generateShortBarcodeNumber } from "@/lib/barcode/barcode-validation";

interface ProductDetailWorkspaceProps {
  productId: string;
}

export function ProductDetailWorkspace({
  productId,
}: ProductDetailWorkspaceProps) {
  const router = useRouter();
  const [activeNav, setActiveNav] = useState<NavSection>("products");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const products = useSyncExternalStore(
    subscribeProducts,
    () => getCatalogSnapshot(INITIAL_CATALOG_PRODUCTS),
    () => INITIAL_CATALOG_PRODUCTS
  );

  const decodedId = decodeURIComponent(productId);

  const product = useMemo(
    () =>
      products.find(
        (p) =>
          p.id === decodedId ||
          p.sku.toLowerCase() === decodedId.toLowerCase()
      ),
    [products, decodedId]
  );

  const quickPrintMatch = useMemo(() => {
    if (!product) return null;
    return QUICK_PRINT_DEFAULTS.find(
      (q) => q.sku.toLowerCase() === product.sku.toLowerCase()
    );
  }, [product]);

  const handlePrintProduct = () => {
    if (!product) return;
    upsertQuickPrintFromCatalog(product, QUICK_PRINT_DEFAULTS);
    router.push(`/?sku=${encodeURIComponent(product.sku)}`);
  };

  const handleDelete = () => {
    if (!product) return;
    const next = products.filter((p) => p.id !== product.id);
    saveCatalogProducts(next);
    removeQuickPrintBySkus([product.sku], QUICK_PRINT_DEFAULTS);
    router.push("/products");
  };

  const handleGenerateShortBarcode = () => {
    if (!product) return;
    const shortCode = generateShortBarcodeNumber(
      products.map((p) => p.barcode)
    );
    const updatedProduct = { ...product, barcode: shortCode };
    const next = products.map((p) =>
      p.id === product.id ? updatedProduct : p
    );
    saveCatalogProducts(next);
    upsertQuickPrintFromCatalog(updatedProduct, QUICK_PRINT_DEFAULTS);
  };

  return (
    <div className="flex min-h-screen w-full bg-[#F4F6F9] text-slate-900">
      {/* Desktop Sidebar */}
      <div className="hidden lg:block">
        <QuickPrintSidebar
          activeNav={activeNav}
          onSelectNav={setActiveNav}
          queueCount={2}
        />
      </div>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 h-full">
            <QuickPrintSidebar
              activeNav={activeNav}
              onSelectNav={(nav) => {
                setActiveNav(nav);
                setMobileMenuOpen(false);
              }}
              queueCount={2}
            />
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="absolute top-3 right-3 rounded-[6px] p-1 text-slate-500 hover:bg-slate-200"
              aria-label="Close sidebar"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-5 py-3 lg:px-7">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="inline-flex size-8 items-center justify-center rounded-[8px] border border-slate-200 text-slate-600 hover:bg-slate-50 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="size-4" />
            </button>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/products"
                className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-slate-200 bg-white px-2.5 text-[12.5px] font-medium text-slate-700 hover:bg-slate-50"
              >
                <ArrowLeft className="size-3.5" />
                <span>Back</span>
              </Link>
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                <h1 className="text-[18px] font-bold tracking-tight text-slate-950">
                  {product ? product.name : "Product Not Found"}
                </h1>
                {product && (
                  <span className="font-mono text-[12.5px] text-slate-500">
                    {product.sku} • {product.category}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3.5">
            <ThemeToggle />
            <div className="hidden items-center gap-2 rounded-full border border-slate-200 bg-slate-50/80 px-3 py-1.5 text-[12px] font-medium text-slate-700 sm:inline-flex">
              <span className="size-2 rounded-full bg-emerald-500" />
              <span>Zebra ZD421 ZPL • 300 DPI</span>
            </div>

            <div className="flex items-center gap-2.5 border-l border-slate-200 pl-3.5">
              <div className="flex size-8 items-center justify-center rounded-full bg-[#0F294A] text-[11.5px] font-bold text-white">
                AM
              </div>
              <div className="leading-tight">
                <div className="text-[12.5px] font-semibold text-slate-900">
                  Aarav Mehta
                </div>
                <div className="text-[11px] text-slate-500">
                  Printer Operator
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Body */}
        <main className="mx-auto w-full max-w-[1440px] flex-1 p-5 lg:p-7">
          {!product ? (
            <div className="rounded-[12px] border border-slate-200 bg-white p-10 text-center shadow-xs">
              <Package className="mx-auto size-8 text-slate-400" />
              <h2 className="mt-3 text-[16px] font-semibold text-slate-900">
                Product not found
              </h2>
              <p className="mt-1 text-[13px] text-slate-500">
                The requested SKU may have been removed from the catalog.
              </p>
              <Link
                href="/products"
                className="mt-4 inline-flex h-9 items-center rounded-[8px] bg-[#0F294A] px-4 text-[12.5px] font-semibold text-white hover:bg-[#163863]"
              >
                Return to Products
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              {/* Left Column: Details & Batches */}
              <div className="space-y-5 lg:col-span-7 xl:col-span-8">
                {/* Overview Card */}
                <section className="rounded-[12px] border border-slate-200 bg-white p-5 shadow-xs">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                    <div className="flex items-start gap-3">
                      <div
                        className={cn(
                          "mt-1 flex size-4.5 shrink-0 items-center justify-center rounded-[2px] border-[1.5px]",
                          product.isVeg
                            ? "border-emerald-700"
                            : "border-red-600"
                        )}
                        title={product.isVeg ? "Vegetarian" : "Non-Vegetarian"}
                      >
                        <span
                          className={cn(
                            "size-2 rounded-full",
                            product.isVeg ? "bg-emerald-700" : "bg-red-600"
                          )}
                        />
                      </div>
                      <div>
                        <h2 className="text-[17px] font-bold text-slate-950">
                          {product.name}
                        </h2>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-[12px] text-slate-500">
                          <span className="font-mono font-semibold text-slate-700">
                            {product.sku}
                          </span>
                          <span>•</span>
                          <span>{product.category}</span>
                          <span>•</span>
                          <span
                            className={cn(
                              "inline-flex items-center rounded-full px-2 py-0.5 text-[10.5px] font-semibold",
                              product.status === "Near Expiry" &&
                                "bg-amber-50 text-amber-700 ring-1 ring-amber-200/80",
                              product.status === "In Stock" &&
                                "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80",
                              product.status === "Low Stock" &&
                                "bg-rose-50 text-rose-700 ring-1 ring-rose-200/80"
                            )}
                          >
                            {product.status}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleDelete}
                        className="inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-rose-200 bg-white px-3 text-[12.5px] font-semibold text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="size-3.5" />
                        <span>Delete</span>
                      </button>
                      <button
                        type="button"
                        onClick={handlePrintProduct}
                        className="inline-flex h-9 items-center gap-1.5 rounded-[8px] bg-[#0F294A] px-4 text-[12.5px] font-semibold text-white hover:bg-[#163863]"
                      >
                        <Printer className="size-3.5" />
                        <span>Print Labels</span>
                      </button>
                    </div>
                  </div>

                  {/* Specs Grid */}
                  <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
                    <div>
                      <div className="text-[11.5px] font-medium text-slate-500">
                        Barcode
                      </div>
                      <div className="mt-1 flex items-center gap-2">
                        <span className="font-mono text-[13px] font-semibold text-slate-900">
                          {product.barcode}
                        </span>
                        <button
                          type="button"
                          onClick={handleGenerateShortBarcode}
                          title="Generate a short 6-digit barcode number"
                          className="inline-flex h-6 items-center gap-1 rounded-[5px] border border-slate-200 bg-slate-50 px-2 text-[10.5px] font-medium text-slate-700 transition-colors hover:bg-slate-100"
                        >
                          <RefreshCw className="size-3" />
                          <span>Short Code</span>
                        </button>
                      </div>
                    </div>
                    <div>
                      <div className="text-[11.5px] font-medium text-slate-500">
                        Net Weight
                      </div>
                      <div className="mt-1 text-[13px] font-semibold text-slate-900">
                        {product.weight}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11.5px] font-medium text-slate-500">
                        MRP (Incl. taxes)
                      </div>
                      <div className="mt-1 font-mono text-[13px] font-semibold text-slate-900">
                        ₹{product.mrp}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11.5px] font-medium text-slate-500">
                        HSN / GST
                      </div>
                      <div className="mt-1 font-mono text-[13px] font-medium text-slate-800">
                        {product.hsnGst}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11.5px] font-medium text-slate-500">
                        Label Template
                      </div>
                      <div className="mt-1 text-[13px] font-medium text-slate-800">
                        {product.template}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11.5px] font-medium text-slate-500">
                        Total Stock
                      </div>
                      <div className="mt-1 font-mono text-[13px] font-semibold text-slate-900">
                        {product.units} units ({product.batchCount}{" "}
                        {product.batchCount === 1 ? "batch" : "batches"})
                      </div>
                    </div>
                  </div>
                </section>

                {/* Active Production Batches */}
                <section className="overflow-hidden rounded-[12px] border border-slate-200 bg-white shadow-xs">
                  <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
                    <h2 className="text-[15px] font-semibold text-slate-900">
                      Production Batches
                    </h2>
                    <Link
                      href="/batches"
                      className="text-[12.5px] font-medium text-blue-600 hover:text-blue-800 hover:underline"
                    >
                      View all batches
                    </Link>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-[13px]">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50/70 text-[11.5px] font-semibold text-slate-500">
                          <th className="py-2.5 pr-4 pl-5">Batch No.</th>
                          <th className="py-2.5 pr-4">Mfg. Date</th>
                          <th className="py-2.5 pr-4">Use By</th>
                          <th className="py-2.5 pr-4">Remaining</th>
                          <th className="py-2.5 pr-5 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {(
                          quickPrintMatch?.batches ?? [
                            {
                              id: "default-batch",
                              batchNo: "B-261204-A",
                              mfgDate: "04 Dec 2026",
                              useByDate: "08 Dec 2026",
                              unitsLeft: product.units,
                              shelfLifeDays: 4,
                            },
                          ]
                        ).map((batch) => (
                          <tr key={batch.id} className="hover:bg-slate-50/70">
                            <td className="py-3 pr-4 pl-5 font-mono text-[12.5px] font-semibold text-slate-900">
                              {batch.batchNo}
                            </td>
                            <td className="py-3 pr-4 text-[12.5px] text-slate-700">
                              {batch.mfgDate}
                            </td>
                            <td className="py-3 pr-4 text-[12.5px] font-medium text-slate-900">
                              {batch.useByDate}
                            </td>
                            <td className="py-3 pr-4 font-mono text-[12.5px] text-slate-800">
                              {batch.unitsLeft} units
                            </td>
                            <td className="py-3 pr-5 text-right">
                              <button
                                type="button"
                                onClick={handlePrintProduct}
                                className="text-[12.5px] font-semibold text-blue-600 hover:text-blue-800 hover:underline"
                              >
                                Print Batch
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              </div>

              {/* Right Column: Label Preview */}
              <div className="lg:col-span-5 xl:col-span-4">
                <div className="rounded-[12px] border border-slate-200 bg-white p-5 shadow-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-[15px] font-semibold text-slate-900">
                        Assigned Label Preview
                      </h2>
                      <p className="mt-0.5 text-[12px] text-slate-500">
                        {product.template}
                      </p>
                    </div>
                    <span className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[10.5px] font-semibold tracking-wider text-blue-700 uppercase">
                      1:1 SCALE
                    </span>
                  </div>

                  <div className="mt-4 rounded-[10px] border border-slate-200/80 bg-[#F1F5F9] p-4 sm:p-5">
                    <div className="label-paper mx-auto max-w-[330px] rounded-[8px] border border-slate-300/90 bg-white p-4 shadow-sm">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
                            {COMPANY_INFO.uppercaseName}
                          </div>
                          <div className="mt-0.5 text-[15px] leading-snug font-bold text-slate-950">
                            {product.name}
                          </div>
                        </div>
                        <div
                          className={cn(
                            "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-[2px] border-[1.5px]",
                            product.isVeg
                              ? "border-emerald-700"
                              : "border-red-600"
                          )}
                        >
                          <span
                            className={cn(
                              "size-2 rounded-full",
                              product.isVeg ? "bg-emerald-700" : "bg-red-600"
                            )}
                          />
                        </div>
                      </div>

                      <div className="mt-3 flex items-baseline justify-between gap-2 border-b border-slate-200 pb-2.5">
                        <div className="text-[12px] text-slate-700">
                          Net Wt:{" "}
                          <span className="font-bold text-slate-950">
                            {product.weight}
                          </span>
                        </div>
                        <div className="text-right">
                          <div className="text-[13.5px] font-bold text-slate-950">
                            MRP ₹{product.mrp}
                          </div>
                          <div className="text-[9.5px] text-slate-500">
                            (Incl. of all taxes)
                          </div>
                        </div>
                      </div>

                      <div className="mt-2.5 text-[10px] leading-relaxed text-slate-700">
                        <span className="font-bold text-slate-900">
                          Ingredients:
                        </span>{" "}
                        {quickPrintMatch?.ingredients ??
                          "Wheat Flour, Water, Butter, Sea Salt."}
                      </div>

                      <div className="mt-3 flex items-end justify-between gap-2 border-t border-slate-100 pt-2.5">
                        <div>
                          <div className="text-[9.5px] font-medium text-slate-500">
                            FSSAI Lic. No.
                          </div>
                          <div className="mt-0.5 font-mono text-[10.5px] font-semibold text-slate-800">
                            {COMPANY_INFO.fssaiLicense}
                          </div>
                        </div>
                        <Ean13Barcode code={product.barcode} />
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handlePrintProduct}
                    className="mt-4 inline-flex h-10 w-full items-center justify-center gap-2 rounded-[8px] bg-[#0F294A] px-4 text-[13px] font-semibold text-white shadow-xs transition-colors hover:bg-[#163863]"
                  >
                    <Printer className="size-4" />
                    <span>Open in Quick Print</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
