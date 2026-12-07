"use client";

import React, {
  useDeferredValue,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  ChevronDown,
  Upload,
  Plus,
  Menu,
  X,
  CheckCircle2,
  Trash2,
  Printer,
  RefreshCw,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  NavSection,
  QuickPrintSidebar,
} from "@/app/quick-print/_components/sidebar";
import { ThemeToggle } from "@/components/theme-toggle";
import { PRODUCTS as QUICK_PRINT_DEFAULTS } from "@/app/quick-print/_components/data";
import {
  getCatalogSnapshot,
  removeQuickPrintBySkus,
  saveCatalogProducts,
  subscribeProducts,
  upsertQuickPrintFromCatalog,
} from "@/lib/product-store";
import {
  CatalogProduct,
  INITIAL_CATALOG_PRODUCTS,
  ProductStockStatus,
} from "./products-data";
import { generateShortBarcodeNumber } from "@/lib/barcode/barcode-validation";

const CATEGORIES = [
  "All Categories",
  "Artisan Breads",
  "Viennoiserie",
  "Granola & Dry",
  "Savory Snacks",
];

const STATUSES: ("All Statuses" | ProductStockStatus)[] = [
  "All Statuses",
  "Near Expiry",
  "In Stock",
  "Low Stock",
];

export function ProductsWorkspace() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [activeNav, setActiveNav] = useState<NavSection>("products");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const products = useSyncExternalStore(
    subscribeProducts,
    () => getCatalogSnapshot(INITIAL_CATALOG_PRODUCTS),
    () => INITIAL_CATALOG_PRODUCTS
  );
  const setProducts = (
    updater:
      | CatalogProduct[]
      | ((prev: CatalogProduct[]) => CatalogProduct[])
  ) => {
    const current = getCatalogSnapshot(INITIAL_CATALOG_PRODUCTS);
    const next = typeof updater === "function" ? updater(current) : updater;
    saveCatalogProducts(next);
  };
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All Categories");
  const [statusFilter, setStatusFilter] = useState("All Statuses");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [toast, setToast] = useState<string | null>(null);

  // Add / Edit Product modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<CatalogProduct | null>(
    null
  );
  const [formName, setFormName] = useState("");
  const [formSku, setFormSku] = useState("");
  const [formWeight, setFormWeight] = useState("250 g");
  const [formCategory, setFormCategory] = useState("Artisan Breads");
  const [formBarcode, setFormBarcode] = useState("104829");
  const [formHsnGst, setFormHsnGst] = useState("1905 • 5%");
  const [formMrp, setFormMrp] = useState("160.00");
  const [formUnits, setFormUnits] = useState("120");
  const [formStatus, setFormStatus] = useState<ProductStockStatus>("In Stock");
  const [formTemplate, setFormTemplate] = useState("FSSAI Pack (75×50)");
  const [formIsVeg, setFormIsVeg] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<CatalogProduct | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  const deferredSearch = useDeferredValue(searchQuery);

  const filteredProducts = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();
    return products.filter((p) => {
      const matchesQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.barcode.includes(q) ||
        p.hsnGst.toLowerCase().includes(q);
      const matchesCategory =
        categoryFilter === "All Categories" || p.category === categoryFilter;
      const matchesStatus =
        statusFilter === "All Statuses" || p.status === statusFilter;
      return matchesQuery && matchesCategory && matchesStatus;
    });
  }, [products, deferredSearch, categoryFilter, statusFilter]);

  const PAGE_SIZE = 5;
  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedProducts = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredProducts.slice(start, start + PAGE_SIZE);
  }, [filteredProducts, safePage]);

  const allSelected =
    paginatedProducts.length > 0 &&
    paginatedProducts.every((p) => selectedIds.includes(p.id));

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(paginatedProducts.map((p) => p.id));
    }
  };

  const toggleSelectRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handlePrintProduct = (product: CatalogProduct) => {
    upsertQuickPrintFromCatalog(product, QUICK_PRINT_DEFAULTS);
    router.push(`/?sku=${encodeURIComponent(product.sku)}`);
  };

  const handleDeleteSelected = () => {
    const count = selectedIds.length;
    const skusToRemove = products
      .filter((p) => selectedIds.includes(p.id))
      .map((p) => p.sku);
    setProducts((prev) => prev.filter((p) => !selectedIds.includes(p.id)));
    removeQuickPrintBySkus(skusToRemove, QUICK_PRINT_DEFAULTS);
    setSelectedIds([]);
    showToast(`Removed ${count} selected ${count === 1 ? "product" : "products"}`);
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    setProducts((prev) => prev.filter((p) => p.id !== deleteTarget.id));
    removeQuickPrintBySkus([deleteTarget.sku], QUICK_PRINT_DEFAULTS);
    setSelectedIds((prev) => prev.filter((id) => id !== deleteTarget.id));
    showToast(`Deleted ${deleteTarget.name} (${deleteTarget.sku})`);
    setDeleteTarget(null);
  };

  const handleCsvImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || "");
      const lines = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      const dataLines =
        lines[0]?.toLowerCase().includes("sku") ? lines.slice(1) : lines;
      const imported: CatalogProduct[] = dataLines
        .map((line, idx) => {
          const cols = line.split(",").map((c) => c.trim());
          if (cols.length < 2 || !cols[0] || !cols[1]) return null;
          return {
            id: `${cols[1].toLowerCase()}-${Date.now()}-${idx}`,
            name: cols[0],
            sku: cols[1].toUpperCase(),
            weight: cols[2] || "250 g",
            category: cols[3] || "Artisan Breads",
            barcode:
              cols[4] ||
              generateShortBarcodeNumber(products.map((p) => p.barcode)),
            hsnGst: cols[5] || "1905 • 5%",
            mrp: cols[6] || "160.00",
            units: parseInt(cols[7] || "100", 10) || 100,
            batchCount: 1,
            status: "In Stock" as ProductStockStatus,
            template: cols[8] || "FSSAI Pack (75×50)",
            isVeg: true,
          };
        })
        .filter((x): x is CatalogProduct => x !== null);

      if (imported.length > 0) {
        setProducts((prev) => [...imported, ...prev]);
        imported.forEach((p) =>
          upsertQuickPrintFromCatalog(p, QUICK_PRINT_DEFAULTS)
        );
        showToast(`Imported ${imported.length} products from ${file.name}`);
      } else {
        showToast("No valid CSV rows found (expected: Name, SKU, Weight, ...)");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const openAddModal = () => {
    setEditingProduct(null);
    setFormName("");
    setFormSku("");
    setFormWeight("250 g");
    setFormCategory("Artisan Breads");
    setFormBarcode(
      generateShortBarcodeNumber(products.map((p) => p.barcode))
    );
    setFormHsnGst("1905 • 5%");
    setFormMrp("160.00");
    setFormUnits("120");
    setFormStatus("In Stock");
    setFormTemplate("FSSAI Pack (75×50)");
    setFormIsVeg(true);
    setModalOpen(true);
  };

  const openEditModal = (product: CatalogProduct) => {
    setEditingProduct(product);
    setFormName(product.name);
    setFormSku(product.sku);
    setFormWeight(product.weight);
    setFormCategory(product.category);
    setFormBarcode(product.barcode);
    setFormHsnGst(product.hsnGst);
    setFormMrp(product.mrp);
    setFormUnits(String(product.units));
    setFormStatus(product.status);
    setFormTemplate(product.template);
    setFormIsVeg(product.isVeg);
    setModalOpen(true);
  };

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formSku.trim()) return;
    const parsedUnits = Math.max(0, parseInt(formUnits, 10) || 0);

    if (editingProduct) {
      const updated: CatalogProduct = {
        ...editingProduct,
        name: formName.trim(),
        sku: formSku.trim().toUpperCase(),
        weight: formWeight.trim(),
        category: formCategory,
        barcode: formBarcode.trim(),
        hsnGst: formHsnGst.trim(),
        mrp: formMrp.trim(),
        units: parsedUnits,
        status: formStatus,
        template: formTemplate,
        isVeg: formIsVeg,
      };
      setProducts((prev) =>
        prev.map((p) => (p.id === editingProduct.id ? updated : p))
      );
      upsertQuickPrintFromCatalog(updated, QUICK_PRINT_DEFAULTS);
      showToast(`Updated ${updated.name}`);
    } else {
      const newProduct: CatalogProduct = {
        id: `${formSku.trim().toLowerCase()}-${Date.now()}`,
        name: formName.trim(),
        sku: formSku.trim().toUpperCase(),
        weight: formWeight.trim(),
        category: formCategory,
        barcode: formBarcode.trim(),
        hsnGst: formHsnGst.trim(),
        mrp: formMrp.trim(),
        units: parsedUnits,
        batchCount: 1,
        status: formStatus,
        template: formTemplate,
        isVeg: formIsVeg,
      };
      setProducts((prev) => [newProduct, ...prev]);
      upsertQuickPrintFromCatalog(newProduct, QUICK_PRINT_DEFAULTS);
      showToast(`Added ${newProduct.name} (${newProduct.sku})`);
    }
    setModalOpen(false);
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
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
              <h1 className="text-[18px] font-bold tracking-tight text-slate-950">
                Products
              </h1>
              <span className="text-[13px] text-slate-500">
                Manage SKUs, EAN-13 barcodes, HSN/GST, and batch stock
              </span>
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

        {/* Status Toast */}
        {toast && (
          <div className="mx-5 mt-4 flex items-center justify-between rounded-[8px] border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-[13px] font-medium text-emerald-800 lg:mx-7">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
              {toast}
            </span>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="text-emerald-700 hover:text-emerald-900"
              aria-label="Dismiss notification"
            >
              <X className="size-4" />
            </button>
          </div>
        )}

        {/* Workspace Body */}
        <main className="mx-auto w-full max-w-[1440px] flex-1 space-y-5 p-5 lg:p-7">
          {/* KPI Summary Cards */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-[12px] border border-slate-200 bg-white px-5 py-4 shadow-xs">
              <div className="text-[12.5px] font-medium text-slate-500">
                Active Products
              </div>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="text-[26px] leading-none font-bold tracking-tight text-slate-950">
                  {products.length}
                </span>
                <span className="text-[12px] text-slate-500">
                  {new Set(products.map((p) => p.category)).size} categories
                </span>
              </div>
            </div>

            <div className="rounded-[12px] border border-slate-200 bg-white px-5 py-4 shadow-xs">
              <div className="text-[12.5px] font-medium text-slate-500">
                Active Batches
              </div>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="text-[26px] leading-none font-bold tracking-tight text-slate-950">
                  {products.reduce((sum, p) => sum + p.batchCount, 0)}
                </span>
                <span className="font-mono text-[12px] text-slate-500">
                  {products.reduce((sum, p) => sum + p.units, 0)} units
                </span>
              </div>
            </div>

            <div className="rounded-[12px] border border-slate-200 bg-white px-5 py-4 shadow-xs">
              <div className="text-[12.5px] font-medium text-slate-500">
                Near-Expiry Alerts
              </div>
              <div className="mt-2 flex items-center justify-between">
                <span className="text-[26px] leading-none font-bold tracking-tight text-amber-600">
                  {products.filter((p) => p.status === "Near Expiry").length}
                </span>
                <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 ring-1 ring-amber-200/80">
                  ≤ 4 days left
                </span>
              </div>
            </div>

            <div className="rounded-[12px] border border-slate-200 bg-white px-5 py-4 shadow-xs">
              <div className="text-[12.5px] font-medium text-slate-500">
                Template Coverage
              </div>
              <div className="mt-2 flex items-center justify-between">
                <span className="text-[26px] leading-none font-bold tracking-tight text-emerald-600">
                  100%
                </span>
                <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200/80">
                  FSSAI Ready
                </span>
              </div>
            </div>
          </section>

          {/* Filter & Action Toolbar */}
          <section className="flex flex-wrap items-center gap-3 rounded-[12px] border border-slate-200 bg-white p-3.5 shadow-xs">
            <div className="relative min-w-[220px] flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search SKU, product name, HSN, or EAN-13..."
                className="h-9.5 w-full rounded-[8px] border border-slate-200 bg-white pr-3 pl-9 text-[13px] text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 focus:outline-none"
              />
            </div>

            <div className="relative">
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="h-9.5 appearance-none rounded-[8px] border border-slate-200 bg-white pr-8 pl-3 text-[12.5px] font-medium text-slate-700 focus:border-blue-500 focus:outline-none"
                aria-label="Filter by category"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2 text-slate-500" />
            </div>

            <div className="relative">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-9.5 appearance-none rounded-[8px] border border-slate-200 bg-white pr-8 pl-3 text-[12.5px] font-medium text-slate-700 focus:border-blue-500 focus:outline-none"
                aria-label="Filter by status"
              >
                {STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2 text-slate-500" />
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.txt"
              onChange={handleCsvImport}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex h-9.5 items-center gap-1.5 rounded-[8px] border border-slate-200 bg-white px-3.5 text-[12.5px] font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              <Upload className="size-3.5 text-slate-500" />
              <span>Import CSV / Excel</span>
            </button>

            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex h-9.5 items-center gap-1.5 rounded-[8px] bg-[#0F294A] px-4 text-[12.5px] font-semibold text-white shadow-xs transition-colors hover:bg-[#163863]"
            >
              <Plus className="size-3.5" />
              <span>Add Product</span>
            </button>
          </section>

          {/* Bulk Selection Bar */}
          {selectedIds.length > 0 && (
            <section className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-blue-200 bg-[#EFF6FF] px-4 py-2.5">
              <span className="text-[12.5px] font-semibold text-[#1D4ED8]">
                {selectedIds.length}{" "}
                {selectedIds.length === 1 ? "product" : "products"} selected
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const first = products.find((p) => p.id === selectedIds[0]);
                    if (first) handlePrintProduct(first);
                  }}
                  className="inline-flex h-8 items-center gap-1.5 rounded-[7px] bg-[#0F294A] px-3 text-[12px] font-semibold text-white hover:bg-[#163863]"
                >
                  <Printer className="size-3.5" />
                  <span>Print Label</span>
                </button>
                <button
                  type="button"
                  onClick={handleDeleteSelected}
                  className="inline-flex h-8 items-center gap-1.5 rounded-[7px] border border-rose-200 bg-white px-3 text-[12px] font-semibold text-rose-700 hover:bg-rose-50"
                >
                  <Trash2 className="size-3.5" />
                  <span>Delete</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  className="h-8 px-2 text-[12px] font-medium text-slate-600 hover:text-slate-900"
                >
                  Clear
                </button>
              </div>
            </section>
          )}

          {/* Products Table */}
          <section className="overflow-hidden rounded-[12px] border border-slate-200 bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-[13px]">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-[11.5px] font-semibold text-slate-500">
                    <th className="w-10 py-3 pr-2 pl-4">
                      <input
                        type="checkbox"
                        checked={allSelected}
                        onChange={toggleSelectAll}
                        aria-label="Select all products"
                        className="size-4 rounded border-slate-300 text-[#0F294A] focus:ring-blue-500"
                      />
                    </th>
                    <th className="py-3 pr-4 font-semibold">Product &amp; SKU</th>
                    <th className="py-3 pr-4 font-semibold">Barcode</th>
                    <th className="py-3 pr-4 font-semibold">HSN / GST</th>
                    <th className="py-3 pr-4 font-semibold">MRP</th>
                    <th className="py-3 pr-4 font-semibold">Batch Stock</th>
                    <th className="py-3 pr-4 font-semibold">Template</th>
                    <th className="py-3 pr-5 text-right font-semibold">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredProducts.length === 0 ? (
                    <tr>
                      <td
                        colSpan={8}
                        className="py-10 text-center text-[13px] text-slate-500"
                      >
                        No products match the current search or filters.
                      </td>
                    </tr>
                  ) : (
                    paginatedProducts.map((product) => {
                      const checked = selectedIds.includes(product.id);
                      return (
                        <tr
                          key={product.id}
                          onClick={() =>
                            router.push(
                              `/products/${encodeURIComponent(product.id)}`
                            )
                          }
                          className={cn(
                            "cursor-pointer transition-colors hover:bg-slate-50/70",
                            checked && "bg-blue-50/40"
                          )}
                        >
                          <td
                            className="py-3.5 pr-2 pl-4"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleSelectRow(product.id)}
                              aria-label={`Select ${product.name}`}
                              className="size-4 rounded border-slate-300 text-[#0F294A] focus:ring-blue-500"
                            />
                          </td>

                          {/* Product & SKU */}
                          <td className="py-3.5 pr-4">
                            <div className="flex items-start gap-2.5">
                              <div
                                className={cn(
                                  "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-[2px] border-[1.5px]",
                                  product.isVeg
                                    ? "border-emerald-700"
                                    : "border-red-600"
                                )}
                                title={
                                  product.isVeg
                                    ? "Vegetarian"
                                    : "Non-Vegetarian"
                                }
                              >
                                <span
                                  className={cn(
                                    "size-1.5 rounded-full",
                                    product.isVeg
                                      ? "bg-emerald-700"
                                      : "bg-red-600"
                                  )}
                                />
                              </div>
                              <div>
                                <div className="text-[13.5px] font-semibold text-slate-900">
                                  {product.name}
                                </div>
                                <div className="mt-0.5 font-mono text-[11px] text-slate-500">
                                  {product.sku} • {product.weight} •{" "}
                                  <span className="font-sans">
                                    {product.category}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </td>

                          {/* Barcode */}
                          <td className="py-3.5 pr-4 font-mono text-[12px] text-slate-700">
                            {product.barcode}
                          </td>

                          {/* HSN / GST */}
                          <td className="py-3.5 pr-4 font-mono text-[12px] text-slate-600">
                            {product.hsnGst}
                          </td>

                          {/* MRP */}
                          <td className="py-3.5 pr-4 font-mono text-[12.5px] font-semibold text-slate-900">
                            ₹{product.mrp}
                          </td>

                          {/* Batch Stock */}
                          <td className="py-3.5 pr-4">
                            <div className="font-mono text-[12px] text-slate-800">
                              {product.units} units{" "}
                              <span className="font-sans text-slate-500">
                                ({product.batchCount}{" "}
                                {product.batchCount === 1 ? "batch" : "batches"})
                              </span>
                            </div>
                            <span
                              className={cn(
                                "mt-1 inline-flex items-center rounded-full px-2 py-0.5 text-[10.5px] font-semibold",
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
                          </td>

                          {/* Template */}
                          <td className="py-3.5 pr-4 text-[12.5px] text-slate-600">
                            {product.template}
                          </td>

                          {/* Actions */}
                          <td
                            className="py-3.5 pr-5 text-right"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="inline-flex items-center gap-3">
                              <button
                                type="button"
                                onClick={() => handlePrintProduct(product)}
                                className="text-[12.5px] font-semibold text-blue-600 hover:text-blue-800 hover:underline"
                              >
                                Print
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditModal(product)}
                                className="text-[12.5px] font-semibold text-slate-600 hover:text-slate-900 hover:underline"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(product)}
                                className="text-[12.5px] font-semibold text-rose-600 hover:text-rose-800 hover:underline"
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Table Footer */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-5 py-3">
              <div className="text-[12px] text-slate-500">
                Showing {paginatedProducts.length} of {filteredProducts.length}{" "}
                products
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="h-8 rounded-[7px] border border-slate-200 bg-white px-3 text-[12px] font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-45"
                >
                  Previous
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                  (page) => (
                    <button
                      key={page}
                      type="button"
                      onClick={() => setCurrentPage(page)}
                      className={cn(
                        "flex size-8 items-center justify-center rounded-[7px] border text-[12px] font-semibold transition-colors",
                        safePage === page
                          ? "border-blue-500 bg-[#EFF6FF] text-[#1D4ED8]"
                          : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                      )}
                    >
                      {page}
                    </button>
                  )
                )}
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() =>
                    setCurrentPage((p) => Math.min(totalPages, p + 1))
                  }
                  className="h-8 rounded-[7px] border border-slate-200 bg-white px-3 text-[12px] font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-45"
                >
                  Next
                </button>
              </div>
            </div>
          </section>
        </main>
      </div>

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-sm rounded-[12px] border border-slate-200 bg-white p-5 shadow-lg">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-[15px] font-bold text-slate-900">
                Delete Product
              </h2>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-[6px] p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close modal"
              >
                <X className="size-4" />
              </button>
            </div>

            <p className="mt-3 text-[13px] leading-relaxed text-slate-600">
              Are you sure you want to delete{" "}
              <span className="font-semibold text-slate-900">
                {deleteTarget.name}
              </span>{" "}
              (<span className="font-mono text-[12px]">{deleteTarget.sku}</span>
              )? This will remove it from Products and Quick Print.
            </p>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="h-9 rounded-[8px] border border-slate-200 px-4 text-[12.5px] font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="h-9 rounded-[8px] bg-rose-600 px-4 text-[12.5px] font-semibold text-white hover:bg-rose-700"
              >
                Delete Product
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Product Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-[12px] border border-slate-200 bg-white p-5 shadow-lg">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-[15px] font-bold text-slate-900">
                {editingProduct ? "Edit Product" : "Add New Product"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-[6px] p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close modal"
              >
                <X className="size-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="mt-4 space-y-3">
              <div>
                <label className="block text-[12px] font-medium text-slate-700">
                  Product Name
                </label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="e.g. Rosemary Focaccia Loaf"
                  className="mt-1 h-9 w-full rounded-[8px] border border-slate-200 px-3 text-[13px] focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] font-medium text-slate-700">
                    SKU
                  </label>
                  <input
                    type="text"
                    required
                    value={formSku}
                    onChange={(e) => setFormSku(e.target.value)}
                    placeholder="BAK-FC-300"
                    className="mt-1 h-9 w-full rounded-[8px] border border-slate-200 px-3 font-mono text-[12.5px] focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-slate-700">
                    Net Weight
                  </label>
                  <input
                    type="text"
                    value={formWeight}
                    onChange={(e) => setFormWeight(e.target.value)}
                    className="mt-1 h-9 w-full rounded-[8px] border border-slate-200 px-3 text-[13px] focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] font-medium text-slate-700">
                    Category
                  </label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className="mt-1 h-9 w-full rounded-[8px] border border-slate-200 bg-white px-2.5 text-[13px] focus:border-blue-500 focus:outline-none"
                  >
                    {CATEGORIES.slice(1).map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-slate-700">
                    MRP (₹)
                  </label>
                  <input
                    type="text"
                    value={formMrp}
                    onChange={(e) => setFormMrp(e.target.value)}
                    className="mt-1 h-9 w-full rounded-[8px] border border-slate-200 px-3 font-mono text-[12.5px] focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] font-medium text-slate-700">
                    Barcode (Short / EAN-13)
                  </label>
                  <div className="mt-1 flex items-center gap-1.5">
                    <input
                      type="text"
                      value={formBarcode}
                      onChange={(e) => setFormBarcode(e.target.value)}
                      placeholder="e.g. 104829"
                      className="h-9 min-w-0 flex-1 rounded-[8px] border border-slate-200 px-3 font-mono text-[12.5px] focus:border-blue-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setFormBarcode(
                          generateShortBarcodeNumber(
                            products.map((p) => p.barcode)
                          )
                        )
                      }
                      title="Generate short 6-digit barcode"
                      className="inline-flex h-9 shrink-0 items-center gap-1 rounded-[8px] border border-slate-200 bg-slate-50 px-2.5 text-[11.5px] font-medium text-slate-700 hover:bg-slate-100"
                    >
                      <RefreshCw className="size-3.5" />
                      <span>Short</span>
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-slate-700">
                    HSN / GST
                  </label>
                  <input
                    type="text"
                    value={formHsnGst}
                    onChange={(e) => setFormHsnGst(e.target.value)}
                    className="mt-1 h-9 w-full rounded-[8px] border border-slate-200 px-3 font-mono text-[12.5px] focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] font-medium text-slate-700">
                    Batch Stock (Units)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={formUnits}
                    onChange={(e) => setFormUnits(e.target.value)}
                    className="mt-1 h-9 w-full rounded-[8px] border border-slate-200 px-3 font-mono text-[12.5px] focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-slate-700">
                    Stock Status
                  </label>
                  <select
                    value={formStatus}
                    onChange={(e) =>
                      setFormStatus(e.target.value as ProductStockStatus)
                    }
                    className="mt-1 h-9 w-full rounded-[8px] border border-slate-200 bg-white px-2.5 text-[13px] focus:border-blue-500 focus:outline-none"
                  >
                    <option value="In Stock">In Stock</option>
                    <option value="Near Expiry">Near Expiry</option>
                    <option value="Low Stock">Low Stock</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-medium text-slate-700">
                  Label Template
                </label>
                <select
                  value={formTemplate}
                  onChange={(e) => setFormTemplate(e.target.value)}
                  className="mt-1 h-9 w-full rounded-[8px] border border-slate-200 bg-white px-2.5 text-[13px] focus:border-blue-500 focus:outline-none"
                >
                  <option value="FSSAI Pack (75×50)">
                    FSSAI Pack (75×50)
                  </option>
                  <option value="Bakery Pouch (50×30)">
                    Bakery Pouch (50×30)
                  </option>
                </select>
              </div>

              <div>
                <label className="block text-[12px] font-medium text-slate-700">
                  Dietary Mark
                </label>
                <div className="mt-1 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setFormIsVeg(true)}
                    className={cn(
                      "flex h-9 items-center justify-center gap-2 rounded-[8px] border text-[12.5px] font-semibold transition-colors",
                      formIsVeg
                        ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    )}
                  >
                    <span className="flex size-3.5 items-center justify-center rounded-[2px] border border-emerald-700 bg-white">
                      <span className="size-1.5 rounded-full bg-emerald-700" />
                    </span>
                    <span>Veg (Green)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormIsVeg(false)}
                    className={cn(
                      "flex h-9 items-center justify-center gap-2 rounded-[8px] border text-[12.5px] font-semibold transition-colors",
                      !formIsVeg
                        ? "border-red-600 bg-red-50 text-red-700"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    )}
                  >
                    <span className="flex size-3.5 items-center justify-center rounded-[2px] border border-red-600 bg-white">
                      <span className="size-1.5 rounded-full bg-red-600" />
                    </span>
                    <span>Non-Veg (Red)</span>
                  </button>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="h-9 rounded-[8px] border border-slate-200 px-4 text-[12.5px] font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-9 rounded-[8px] bg-[#0F294A] px-4 text-[12.5px] font-semibold text-white hover:bg-[#163863]"
                >
                  {editingProduct ? "Save Changes" : "Add Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
