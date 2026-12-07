"use client";

import React, {
  useCallback,
  useDeferredValue,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
  Search,
  ScanBarcode,
  ChevronDown,
  Menu,
  X,
  CheckCircle2,
  Plus,
  RefreshCw,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  COMPANY_INFO,
  INITIAL_PRINT_JOBS,
  LABEL_TEMPLATES,
  PRODUCTS,
  PrintJob,
  ProductSku,
  TARGET_PRINTERS,
} from "./data";
import {
  enqueueQueueJob,
  getNextPrintJobId,
  getQuickPrintSnapshot,
  getSavedTemplatesSnapshot,
  SavedTemplateRecord,
  saveQuickPrintProducts,
  subscribeProducts,
} from "@/lib/product-store";
import { INITIAL_STUDIO_LAYERS } from "@/app/label-studio/_components/studio-data";
import { INITIAL_QUEUE_JOBS } from "@/app/print-queue/_components/queue-data";
import { NavSection, QuickPrintSidebar } from "./sidebar";
import { ThemeToggle } from "@/components/theme-toggle";
import { LiveLabelPreview } from "./live-label-preview";
import { Ean13Barcode } from "./ean13-barcode";
import { preloadBarcodeDetector } from "@/lib/barcode/barcode-detector.service";
import { generateShortBarcodeNumber } from "@/lib/barcode/barcode-validation";
import { useHardwareScanner } from "@/hooks/use-hardware-scanner";

const BarcodeScannerModal = dynamic(
  () =>
    import("./barcode-scanner-modal").then((m) => m.BarcodeScannerModal),
  { ssr: false }
);

const emptySubscribe = () => () => {};

function useUrlParam(key: string): string | null {
  return useSyncExternalStore(
    emptySubscribe,
    () => new URLSearchParams(window.location.search).get(key),
    () => null
  );
}

export function QuickPrintWorkspace() {
  const router = useRouter();
  const [activeNav, setActiveNav] = useState<NavSection>("quick-print");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const products = useSyncExternalStore(
    subscribeProducts,
    () => getQuickPrintSnapshot(PRODUCTS),
    () => PRODUCTS
  );
  const setProducts = (
    updater: ProductSku[] | ((prev: ProductSku[]) => ProductSku[])
  ) => {
    const current = getQuickPrintSnapshot(PRODUCTS);
    const next = typeof updater === "function" ? updater(current) : updater;
    saveQuickPrintProducts(next);
  };

  const urlSku = useUrlParam("sku");
  const urlBatch = useUrlParam("batch");

  // Product & Batch selection
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedProductId, setSelectedProductId] = useState<string | null>(
    null
  );
  const [selectedBatchId, setSelectedBatchId] = useState<string | null>(null);

  // Template, Printer & Copies
  const [selectedTemplateId, setSelectedTemplateId] = useState(
    LABEL_TEMPLATES[0].id
  );
  const [selectedPrinterId, setSelectedPrinterId] = useState(
    TARGET_PRINTERS[0].id
  );
  const [copies, setCopies] = useState<number>(50);

  // Print-Time Field Overrides (null = use selected product/batch default)
  const [mrpOverrideState, setMrpOverride] = useState<string | null>(null);
  const [batchNoOverrideState, setBatchNoOverride] = useState<string | null>(
    null
  );
  const [useByOverrideState, setUseByOverride] = useState<string | null>(null);

  // Print jobs & UI feedback
  const [printJobs, setPrintJobs] = useState<PrintJob[]>(INITIAL_PRINT_JOBS);
  const [queueCount, setQueueCount] = useState<number>(2);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isPrinting, setIsPrinting] = useState(false);
  const [printCopiesCount, setPrintCopiesCount] = useState(1);

  // Add Product modal state
  const [addProductOpen, setAddProductOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newSku, setNewSku] = useState("");
  const [newWeight, setNewWeight] = useState("250 g");
  const [newMrp, setNewMrp] = useState("160.00");
  const [newEan13, setNewEan13] = useState("104829");
  const [newIngredients, setNewIngredients] = useState(
    "Wheat Flour, Water, Butter, Sea Salt."
  );
  const [newAllergen, setNewAllergen] = useState("Contains Wheat (Gluten).");
  const [newBatchNo, setNewBatchNo] = useState("B-261204-A");
  const [newShelfLife, setNewShelfLife] = useState("4");
  const [newUnits, setNewUnits] = useState("120");
  const [newIsVeg, setNewIsVeg] = useState(true);

  const selectedProduct = useMemo(() => {
    if (products.length === 0) return undefined;
    if (selectedProductId) {
      const explicit = products.find((p) => p.id === selectedProductId);
      if (explicit) return explicit;
    }
    if (urlSku) {
      const fromUrl = products.find(
        (p) => p.sku.toLowerCase() === urlSku.toLowerCase()
      );
      if (fromUrl) return fromUrl;
    }
    return products[0];
  }, [products, selectedProductId, urlSku]);

  const selectedBatch = useMemo(() => {
    if (!selectedProduct) return undefined;
    if (selectedBatchId) {
      const explicit = selectedProduct.batches.find(
        (b) => b.id === selectedBatchId
      );
      if (explicit) return explicit;
    }
    if (urlBatch) {
      const fromUrl = selectedProduct.batches.find(
        (b) => b.batchNo.toLowerCase() === urlBatch.toLowerCase()
      );
      if (fromUrl) return fromUrl;
    }
    return selectedProduct.batches[0];
  }, [selectedProduct, selectedBatchId, urlBatch]);

  const mrpOverride = mrpOverrideState ?? selectedProduct?.mrp ?? "";
  const batchNoOverride = batchNoOverrideState ?? selectedBatch?.batchNo ?? "";
  const useByOverride = useByOverrideState ?? selectedBatch?.useByDate ?? "";

  const defaultTemplateRecords: SavedTemplateRecord[] = useMemo(
    () =>
      LABEL_TEMPLATES.map((t, idx) => ({
        id: t.id,
        name: t.name,
        version: idx === 0 ? "v2.4" : "v1.0",
        dimensions: t.dimensions,
        mediaType: t.mediaType,
        layers: INITIAL_STUDIO_LAYERS,
        updatedAt: "04 Dec 2026",
      })),
    []
  );

  const savedTemplates = useSyncExternalStore(
    subscribeProducts,
    () => getSavedTemplatesSnapshot(defaultTemplateRecords),
    () => defaultTemplateRecords
  );

  const selectedTemplate = useMemo(
    () =>
      savedTemplates.find((t) => t.id === selectedTemplateId) ??
      savedTemplates[0],
    [savedTemplates, selectedTemplateId]
  );

  const selectedPrinter = useMemo(
    () =>
      TARGET_PRINTERS.find((p) => p.id === selectedPrinterId) ??
      TARGET_PRINTERS[0],
    [selectedPrinterId]
  );

  const deferredSearch = useDeferredValue(searchQuery);

  const filteredProducts = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.ean13.includes(q)
    );
  }, [products, deferredSearch]);

  const showToast = (msg: string) => {
    setStatusMessage(msg);
    window.setTimeout(() => {
      setStatusMessage((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const handleSelectProduct = (productId: string) => {
    const product = products.find((p) => p.id === productId);
    if (!product) return;
    const defaultBatch = product.batches[0];
    setSelectedProductId(product.id);
    setSelectedBatchId(defaultBatch.id);
    setMrpOverride(product.mrp);
    setBatchNoOverride(defaultBatch.batchNo);
    setUseByOverride(defaultBatch.useByDate);
  };

  const handleAddProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newSku.trim()) return;

    const shelfDays = Math.max(1, parseInt(newShelfLife, 10) || 4);
    const unitsLeft = Math.max(1, parseInt(newUnits, 10) || 100);
    const batchId = `${newBatchNo.trim().toLowerCase()}-${Date.now()}`;
    const created: ProductSku = {
      id: `${newSku.trim().toLowerCase()}-${Date.now()}`,
      name: newName.trim(),
      shortName: newName.trim(),
      sku: newSku.trim().toUpperCase(),
      weight: newWeight.trim() || "250 g",
      mrp: newMrp.trim() || "150.00",
      ean13:
        newEan13.trim() ||
        generateShortBarcodeNumber(products.map((p) => p.ean13)),
      ingredients:
        newIngredients.trim() || "Wheat Flour, Water, Sea Salt.",
      allergen: newAllergen.trim() || "Contains Wheat (Gluten).",
      isVeg: newIsVeg,
      batches: [
        {
          id: batchId,
          batchNo: newBatchNo.trim().toUpperCase() || "B-261204-A",
          mfgDate: "04 Dec 2026",
          useByDate: "08 Dec 2026",
          unitsLeft,
          shelfLifeDays: shelfDays,
        },
      ],
    };

    setProducts((prev) => [created, ...prev]);
    setSelectedProductId(created.id);
    setSelectedBatchId(batchId);
    setMrpOverride(created.mrp);
    setBatchNoOverride(created.batches[0].batchNo);
    setUseByOverride(created.batches[0].useByDate);
    setAddProductOpen(false);
    setNewName("");
    setNewSku("");
    showToast(`Added ${created.name} (${created.sku})`);
  };

  const handleSelectBatch = (batchId: string) => {
    if (!selectedProduct) return;
    const batch = selectedProduct.batches.find((b) => b.id === batchId);
    if (!batch) return;
    setSelectedBatchId(batch.id);
    setBatchNoOverride(batch.batchNo);
    setUseByOverride(batch.useByDate);
  };

  const handleResetOverrides = () => {
    setMrpOverride(selectedProduct?.mrp ?? "");
    setBatchNoOverride(selectedBatch?.batchNo ?? "");
    setUseByOverride(selectedBatch?.useByDate ?? "");
  };

  const enqueuePrintJob = (labelCount: number, isTest = false) => {
    if (!selectedProduct || !selectedBatch) {
      showToast("Add or select a product first");
      return;
    }
    const safeCount = Math.max(1, Number.isFinite(labelCount) ? labelCount : 1);
    const activeBatchNo = batchNoOverride.trim() || selectedBatch.batchNo;
    const jobId = getNextPrintJobId(
      INITIAL_QUEUE_JOBS,
      printJobs.map((j) => j.id)
    );
    const newJob: PrintJob = {
      id: jobId,
      productAndBatch: `${selectedProduct.shortName} • ${activeBatchNo}`,
      copies: safeCount,
      status: "Submitted",
    };
    setPrintJobs((prev) => [newJob, ...prev]);
    setQueueCount((prev) => prev + 1);
    enqueueQueueJob(
      {
        id: jobId,
        productName: selectedProduct.name,
        batchAndSize: `${activeBatchNo} • ${selectedTemplate.dimensions}`,
        printerAndAgent: `${selectedPrinter.name.split(" (")[0]} (WIN-PACK-01)`,
        copies: safeCount,
        priority: isTest ? "Normal" : "High",
        state: "Submitted",
      },
      INITIAL_QUEUE_JOBS
    );

    setPrintCopiesCount(safeCount);
    setIsPrinting(true);
    window.setTimeout(() => {
      window.print();
      setIsPrinting(false);
    }, 100);

    showToast(
      isTest
        ? `Test label sent to ${selectedPrinter.shortLabel}`
        : `Submitted ${safeCount} labels (${newJob.id}) to ${selectedPrinter.shortLabel}`
    );
  };

  const handleReprint = (job: PrintJob) => {
    const jobId = getNextPrintJobId(
      INITIAL_QUEUE_JOBS,
      printJobs.map((j) => j.id)
    );
    const reprintedJob: PrintJob = {
      id: jobId,
      productAndBatch: job.productAndBatch,
      copies: job.copies,
      status: "Submitted",
    };
    setPrintJobs((prev) => [reprintedJob, ...prev]);
    setQueueCount((prev) => prev + 1);
    showToast(`Reprint queued for ${job.productAndBatch} (${job.copies} copies)`);
  };

  const handleBarcodeDetected = useCallback(
    (code: string) => {
      const trimmed = code.trim();
      if (!trimmed) return;
      const match = products.find(
        (p) =>
          p.ean13 === trimmed ||
          p.sku.toLowerCase() === trimmed.toLowerCase()
      );
      setScannerOpen(false);
      if (match) {
        handleSelectProduct(match.id);
        showToast(`Scanned ${match.name} (${match.sku})`);
      } else {
        setSearchQuery(trimmed);
        showToast(`Scanned "${trimmed}" — no exact SKU match`);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [products]
  );

  useHardwareScanner({
    enabled: !scannerOpen && !addProductOpen,
    onScan: handleBarcodeDetected,
  });

  const quickQuantities = [10, 25, 50, 100];

  return (
    <>
    <div className="flex min-h-screen w-full bg-[#F4F6F9] text-slate-900 print:hidden">
      {/* Desktop Sidebar */}
      <div className="hidden lg:block">
        <QuickPrintSidebar
          activeNav={activeNav}
          onSelectNav={setActiveNav}
          queueCount={queueCount}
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
              queueCount={queueCount}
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
                Quick Print
              </h1>
              <span className="text-[13px] text-slate-500">
                Select product, batch, and copies to print immediately
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3.5">
            <ThemeToggle />
            {/* Printer Status Pill */}
            <div className="hidden items-center gap-2 rounded-full border border-slate-200 bg-slate-50/80 px-3 py-1.5 text-[12px] font-medium text-slate-700 sm:inline-flex">
              <span className="size-2 rounded-full bg-emerald-500" />
              <span>{selectedPrinter.shortLabel}</span>
            </div>

            {/* Operator Profile */}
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
        {statusMessage && (
          <div className="mx-5 mt-4 flex items-center justify-between rounded-[8px] border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-[13px] font-medium text-emerald-800 lg:mx-7">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
              {statusMessage}
            </span>
            <button
              type="button"
              onClick={() => setStatusMessage(null)}
              className="text-emerald-700 hover:text-emerald-900"
              aria-label="Dismiss notification"
            >
              <X className="size-4" />
            </button>
          </div>
        )}

        {/* Workspace Grid */}
        <main className="mx-auto grid w-full max-w-[1440px] flex-1 grid-cols-1 gap-5 p-5 lg:grid-cols-12 lg:p-7">
          {/* Left Column */}
          <div className="space-y-5 lg:col-span-7 xl:col-span-8">
            {/* Card 1: 1. Select Product */}
            <section className="rounded-[12px] border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-[15px] font-semibold text-slate-900">
                  1. Select Product
                </h2>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onMouseEnter={() => preloadBarcodeDetector()}
                    onFocus={() => preloadBarcodeDetector()}
                    onClick={() => setScannerOpen((v) => !v)}
                    className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-slate-200 bg-white px-3 text-[12.5px] font-medium text-slate-700 transition-colors hover:bg-slate-50"
                  >
                    <ScanBarcode className="size-3.5 text-slate-600" />
                    <span>Scan Barcode</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAddProductOpen(true)}
                    className="inline-flex h-8 items-center gap-1.5 rounded-[8px] bg-[#0F294A] px-3 text-[12.5px] font-semibold text-white shadow-xs transition-colors hover:bg-[#163863]"
                  >
                    <Plus className="size-3.5" />
                    <span>Add Product</span>
                  </button>
                </div>
              </div>

              {/* Search Bar */}
              <div className="relative mt-3.5">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by product name, SKU, or EAN-13 barcode..."
                  className="h-10 w-full rounded-[8px] border border-slate-200 bg-white pr-3 pl-9 text-[13px] text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 focus:outline-none"
                />
              </div>

              {/* Favorite SKUs */}
              <div className="mt-4">
                <div className="text-[11.5px] font-medium text-slate-500">
                  Favorite Bakery &amp; Food SKUs
                </div>
                {filteredProducts.length === 0 ? (
                  <div className="mt-2 rounded-[8px] border border-dashed border-slate-200 py-6 text-center text-[13px] text-slate-500">
                    {products.length === 0
                      ? "No products added yet — click + Add Product above to create your first SKU."
                      : `No products match "${searchQuery}".`}
                  </div>
                ) : (
                  <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {filteredProducts.map((product) => {
                      const isSelected = product.id === selectedProduct?.id;
                      return (
                        <button
                          key={product.id}
                          type="button"
                          onClick={() => handleSelectProduct(product.id)}
                          className={cn(
                            "flex flex-col items-start rounded-[10px] border px-3.5 py-2.5 text-left transition-all",
                            isSelected
                              ? "border-blue-500 bg-[#EFF6FF] ring-1 ring-blue-500/20"
                              : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70"
                          )}
                        >
                          <span className="text-[13.5px] font-semibold text-slate-900">
                            {product.name}
                          </span>
                          <span className="mt-0.5 font-mono text-[11.5px] text-slate-500">
                            {product.sku} • {product.weight} • ₹{product.mrp}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </section>

            {/* Card 2: 2. Batch, Template & Printer */}
            <section className="rounded-[12px] border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-[15px] font-semibold text-slate-900">
                  2. Batch, Template &amp; Printer
                </h2>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11.5px] font-semibold text-amber-800">
                  <span className="size-1.5 rounded-full bg-amber-500" />
                  {selectedBatch?.shelfLifeDays ?? 0} days shelf life
                </span>
              </div>

              {/* Production Batch */}
              <div className="mt-4">
                <label
                  htmlFor="production-batch"
                  className="block text-[12px] font-medium text-slate-700"
                >
                  Production Batch
                </label>
                <div className="relative mt-1.5">
                  <select
                    id="production-batch"
                    value={selectedBatch?.id ?? ""}
                    onChange={(e) => handleSelectBatch(e.target.value)}
                    disabled={!selectedProduct}
                    className="h-9.5 w-full appearance-none rounded-[8px] border border-slate-200 bg-white pr-8 pl-3 text-[13px] font-medium text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 focus:outline-none disabled:bg-slate-50"
                  >
                    {!selectedProduct ? (
                      <option value="">No batches available</option>
                    ) : (
                      selectedProduct.batches.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.batchNo} • Mfg: {b.mfgDate} • Use By: {b.useByDate} (
                          {b.unitsLeft} units left)
                        </option>
                      ))
                    )}
                  </select>
                  <ChevronDown className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-slate-500" />
                </div>
              </div>

              {/* Label Template & Target Printer */}
              <div className="mt-3.5 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="label-template"
                    className="block text-[12px] font-medium text-slate-700"
                  >
                    Label Template
                  </label>
                  <div className="relative mt-1.5">
                    <select
                      id="label-template"
                      value={selectedTemplate.id}
                      onChange={(e) => setSelectedTemplateId(e.target.value)}
                      className="h-9.5 w-full appearance-none rounded-[8px] border border-slate-200 bg-white pr-8 pl-3 text-[13px] font-medium text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 focus:outline-none"
                    >
                      {savedTemplates.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-slate-500" />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="target-printer"
                    className="block text-[12px] font-medium text-slate-700"
                  >
                    Target Printer
                  </label>
                  <div className="relative mt-1.5">
                    <select
                      id="target-printer"
                      value={selectedPrinter.id}
                      onChange={(e) => setSelectedPrinterId(e.target.value)}
                      className="h-9.5 w-full appearance-none rounded-[8px] border border-slate-200 bg-white pr-8 pl-3 text-[13px] font-medium text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 focus:outline-none"
                    >
                      {TARGET_PRINTERS.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-slate-500" />
                  </div>
                </div>
              </div>

              {/* Sticker Quantity & Quick Set */}
              <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
                <div className="w-full sm:w-[200px]">
                  <label
                    htmlFor="sticker-quantity"
                    className="block text-[12px] font-medium text-slate-700"
                  >
                    Sticker Quantity (Copies)
                  </label>
                  <input
                    id="sticker-quantity"
                    type="number"
                    min={1}
                    max={9999}
                    value={copies}
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10);
                      setCopies(Number.isNaN(val) ? 1 : Math.max(1, val));
                    }}
                    className="mt-1.5 h-9.5 w-full rounded-[8px] border border-slate-200 bg-white px-3 font-mono text-[13.5px] font-semibold text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="mr-1 text-[12px] font-medium text-slate-500">
                    Quick set:
                  </span>
                  {quickQuantities.map((qty) => (
                    <button
                      key={qty}
                      type="button"
                      onClick={() => setCopies(qty)}
                      className={cn(
                        "h-8 rounded-[8px] border px-2.5 font-mono text-[12px] font-medium transition-colors",
                        copies === qty
                          ? "border-blue-500 bg-blue-50 text-blue-700"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      )}
                    >
                      {qty}
                    </button>
                  ))}
                  <button
                    type="button"
                    disabled={!selectedBatch}
                    onClick={() =>
                      selectedBatch && setCopies(selectedBatch.unitsLeft)
                    }
                    className={cn(
                      "h-8 rounded-[8px] border px-3 text-[12px] font-medium transition-colors disabled:opacity-45",
                      copies === (selectedBatch?.unitsLeft ?? -1)
                        ? "border-blue-500 bg-blue-50 text-blue-700"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    )}
                  >
                    Full Batch ({selectedBatch?.unitsLeft ?? 0})
                  </button>
                </div>
              </div>

              {/* Print-Time Field Overrides */}
              <div className="mt-5 border-t border-slate-100 pt-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12.5px] font-semibold text-slate-800">
                    Print-Time Field Overrides
                  </span>
                  <button
                    type="button"
                    onClick={handleResetOverrides}
                    className="text-[12px] font-medium text-blue-600 hover:text-blue-800 hover:underline"
                  >
                    Reset to batch defaults
                  </button>
                </div>

                <div className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label
                      htmlFor="override-mrp"
                      className="block text-[11.5px] font-medium text-slate-500"
                    >
                      MRP (₹)
                    </label>
                    <input
                      id="override-mrp"
                      type="text"
                      value={mrpOverride}
                      onChange={(e) => setMrpOverride(e.target.value)}
                      className="mt-1 h-9 w-full rounded-[8px] border border-slate-200 bg-white px-2.5 font-mono text-[12.5px] text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="override-batch"
                      className="block text-[11.5px] font-medium text-slate-500"
                    >
                      Batch No.
                    </label>
                    <input
                      id="override-batch"
                      type="text"
                      value={batchNoOverride}
                      onChange={(e) => setBatchNoOverride(e.target.value)}
                      className="mt-1 h-9 w-full rounded-[8px] border border-slate-200 bg-white px-2.5 font-mono text-[12.5px] text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="override-useby"
                      className="block text-[11.5px] font-medium text-slate-500"
                    >
                      Use By Date
                    </label>
                    <input
                      id="override-useby"
                      type="text"
                      value={useByOverride}
                      onChange={(e) => setUseByOverride(e.target.value)}
                      className="mt-1 h-9 w-full rounded-[8px] border border-slate-200 bg-white px-2.5 font-mono text-[12.5px] text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* Card 3: Recent Print Jobs */}
            <section className="rounded-[12px] border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[15px] font-semibold text-slate-900">
                  Recent Print Jobs
                </h2>
                <button
                  type="button"
                  onClick={() => router.push("/print-queue")}
                  className="text-[12.5px] font-medium text-blue-600 hover:text-blue-800 hover:underline"
                >
                  View full queue
                </button>
              </div>

              <div className="mt-3 overflow-x-auto">
                <table className="w-full border-collapse text-left text-[13px]">
                  <thead>
                    <tr className="border-b border-slate-200 text-[11.5px] font-medium text-slate-500">
                      <th className="py-2 pr-3 font-medium">Job ID</th>
                      <th className="py-2 pr-3 font-medium">
                        Product &amp; Batch
                      </th>
                      <th className="py-2 pr-3 font-medium">Copies</th>
                      <th className="py-2 pr-3 font-medium">Status</th>
                      <th className="py-2 text-right font-medium">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {printJobs.length === 0 ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="py-6 text-center text-[12.5px] text-slate-500"
                        >
                          No recent print jobs yet.
                        </td>
                      </tr>
                    ) : (
                      printJobs.slice(0, 5).map((job, idx) => (
                      <tr key={`${job.id}-${idx}`} className="hover:bg-slate-50/70">
                        <td className="py-2.5 pr-3 font-mono text-[12.5px] font-medium text-slate-700">
                          {job.id}
                        </td>
                        <td className="py-2.5 pr-3 font-medium text-slate-900">
                          {job.productAndBatch}
                        </td>
                        <td className="py-2.5 pr-3 font-mono text-[12.5px] text-slate-700">
                          {job.copies}
                        </td>
                        <td className="py-2.5 pr-3">
                          <span
                            className={cn(
                              "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                              job.status === "Printed"
                                ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80"
                                : "bg-amber-50 text-amber-700 ring-1 ring-amber-200/80"
                            )}
                          >
                            {job.status}
                          </span>
                        </td>
                        <td className="py-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => handleReprint(job)}
                            className="text-[12.5px] font-semibold text-blue-600 hover:text-blue-800 hover:underline"
                          >
                            Reprint
                          </button>
                        </td>
                      </tr>
                    ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>

          {/* Right Column: Live Label Preview */}
          <div className="lg:col-span-5 xl:col-span-4">
            <div className="lg:sticky lg:top-6">
              {selectedProduct && selectedBatch ? (
                <LiveLabelPreview
                  product={selectedProduct}
                  batch={selectedBatch}
                  template={selectedTemplate}
                  mrpOverride={mrpOverride}
                  batchNoOverride={batchNoOverride}
                  useByOverride={useByOverride}
                  copies={copies}
                  onTestPrint={() => enqueuePrintJob(1, true)}
                  onPrintLabels={() => enqueuePrintJob(copies, false)}
                  isPrinting={isPrinting}
                />
              ) : (
                <div className="rounded-[12px] border border-slate-200 bg-white p-6 text-center shadow-xs">
                  <h2 className="text-[15px] font-semibold text-slate-900">
                    Live Label Preview
                  </h2>
                  <p className="mt-2 text-[13px] text-slate-500">
                    Add or select a product on the left to preview and print its
                    thermal label.
                  </p>
                </div>
              )}
            </div>
          </div>
        </main>
      </div>

      {/* Add Product Modal */}
      {addProductOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-[12px] border border-slate-200 bg-white p-5 shadow-lg">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-[15px] font-bold text-slate-900">
                Add Product to Quick Print
              </h2>
              <button
                type="button"
                onClick={() => setAddProductOpen(false)}
                className="rounded-[6px] p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close modal"
              >
                <X className="size-4" />
              </button>
            </div>

            <form onSubmit={handleAddProduct} className="mt-4 space-y-3">
              <div>
                <label className="block text-[12px] font-medium text-slate-700">
                  Product Name
                </label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Rosemary Focaccia Loaf"
                  className="mt-1 h-9 w-full rounded-[8px] border border-slate-200 px-3 text-[13px] focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[12px] font-medium text-slate-700">
                    SKU
                  </label>
                  <input
                    type="text"
                    required
                    value={newSku}
                    onChange={(e) => setNewSku(e.target.value)}
                    placeholder="BAK-FC-300"
                    className="mt-1 h-9 w-full rounded-[8px] border border-slate-200 px-2.5 font-mono text-[12px] focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-slate-700">
                    Net Wt
                  </label>
                  <input
                    type="text"
                    value={newWeight}
                    onChange={(e) => setNewWeight(e.target.value)}
                    className="mt-1 h-9 w-full rounded-[8px] border border-slate-200 px-2.5 text-[13px] focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-slate-700">
                    MRP (₹)
                  </label>
                  <input
                    type="text"
                    value={newMrp}
                    onChange={(e) => setNewMrp(e.target.value)}
                    className="mt-1 h-9 w-full rounded-[8px] border border-slate-200 px-2.5 font-mono text-[12px] focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[12px] font-medium text-slate-700">
                    Barcode (Short / EAN-13)
                  </label>
                  <div className="mt-1 flex items-center gap-1.5">
                    <input
                      type="text"
                      value={newEan13}
                      onChange={(e) => setNewEan13(e.target.value)}
                      placeholder="e.g. 104829"
                      className="h-9 min-w-0 flex-1 rounded-[8px] border border-slate-200 px-2.5 font-mono text-[12px] focus:border-blue-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setNewEan13(
                          generateShortBarcodeNumber(
                            products.map((p) => p.ean13)
                          )
                        )
                      }
                      title="Generate short 6-digit barcode"
                      className="inline-flex h-9 shrink-0 items-center gap-1 rounded-[8px] border border-slate-200 bg-slate-50 px-2 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                    >
                      <RefreshCw className="size-3" />
                      <span>Short</span>
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-slate-700">
                    Initial Batch No.
                  </label>
                  <input
                    type="text"
                    value={newBatchNo}
                    onChange={(e) => setNewBatchNo(e.target.value)}
                    className="mt-1 h-9 w-full rounded-[8px] border border-slate-200 px-2.5 font-mono text-[12px] focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[12px] font-medium text-slate-700">
                    Shelf Life (Days)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={newShelfLife}
                    onChange={(e) => setNewShelfLife(e.target.value)}
                    className="mt-1 h-9 w-full rounded-[8px] border border-slate-200 px-2.5 font-mono text-[12px] focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-slate-700">
                    Batch Quantity
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={newUnits}
                    onChange={(e) => setNewUnits(e.target.value)}
                    className="mt-1 h-9 w-full rounded-[8px] border border-slate-200 px-2.5 font-mono text-[12px] focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-medium text-slate-700">
                  Ingredients
                </label>
                <input
                  type="text"
                  value={newIngredients}
                  onChange={(e) => setNewIngredients(e.target.value)}
                  className="mt-1 h-9 w-full rounded-[8px] border border-slate-200 px-3 text-[12.5px] focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[12px] font-medium text-slate-700">
                  Allergen Info
                </label>
                <input
                  type="text"
                  value={newAllergen}
                  onChange={(e) => setNewAllergen(e.target.value)}
                  className="mt-1 h-9 w-full rounded-[8px] border border-slate-200 px-3 text-[12.5px] focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[12px] font-medium text-slate-700">
                  Dietary Mark
                </label>
                <div className="mt-1 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setNewIsVeg(true)}
                    className={cn(
                      "flex h-9 items-center justify-center gap-2 rounded-[8px] border text-[12.5px] font-semibold transition-colors",
                      newIsVeg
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
                    onClick={() => setNewIsVeg(false)}
                    className={cn(
                      "flex h-9 items-center justify-center gap-2 rounded-[8px] border text-[12.5px] font-semibold transition-colors",
                      !newIsVeg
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
                  onClick={() => setAddProductOpen(false)}
                  className="h-9 rounded-[8px] border border-slate-200 px-4 text-[12.5px] font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-9 rounded-[8px] bg-[#0F294A] px-4 text-[12.5px] font-semibold text-white hover:bg-[#163863]"
                >
                  Add &amp; Select
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>

    {/* Camera Barcode Scanner Modal */}
    <BarcodeScannerModal
      open={scannerOpen}
      onClose={() => setScannerOpen(false)}
      onDetected={handleBarcodeDetected}
    />

    {/* Printable Thermal Label Sheet (mounted only during browser print) */}
    {isPrinting && selectedProduct && selectedBatch && (
      <div className="hidden print:grid print:grid-cols-2 print:gap-3 print:bg-white print:p-2">
        {Array.from({ length: printCopiesCount }, (_, idx) => (
          <div
            key={idx}
            className="break-inside-avoid rounded-[6px] border border-slate-300 bg-white p-3.5"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[9.5px] font-semibold tracking-wider text-slate-500 uppercase">
                  {COMPANY_INFO.uppercaseName}
                </div>
                <div className="mt-0.5 text-[14px] leading-snug font-bold text-slate-950">
                  {selectedProduct.name}
                </div>
              </div>
              <div
                className={`mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-[2px] border-[1.5px] ${
                  selectedProduct.isVeg
                    ? "border-emerald-700"
                    : "border-red-600"
                }`}
              >
                <span
                  className={`size-2 rounded-full ${
                    selectedProduct.isVeg ? "bg-emerald-700" : "bg-red-600"
                  }`}
                />
              </div>
            </div>

            <div className="mt-2.5 flex items-baseline justify-between gap-2 border-b border-slate-200 pb-2">
              <div className="text-[11.5px] text-slate-700">
                Net Wt:{" "}
                <span className="font-bold text-slate-950">
                  {selectedProduct.weight}
                </span>
              </div>
              <div className="text-right">
                <div className="text-[13px] font-bold text-slate-950">
                  MRP ₹{mrpOverride.trim() || selectedProduct.mrp}
                </div>
                <div className="text-[9px] text-slate-500">
                  (Incl. of all taxes)
                </div>
              </div>
            </div>

            <div className="mt-2 grid grid-cols-3 gap-2 rounded-[4px] bg-slate-100 px-2 py-1.5">
              <div>
                <div className="text-[9px] font-medium text-slate-500">
                  Batch No.
                </div>
                <div className="font-mono text-[10px] font-bold text-slate-900">
                  {batchNoOverride.trim() || selectedBatch.batchNo}
                </div>
              </div>
              <div>
                <div className="text-[9px] font-medium text-slate-500">
                  Mfg. Date
                </div>
                <div className="text-[10px] font-semibold text-slate-900">
                  {selectedBatch.mfgDate}
                </div>
              </div>
              <div>
                <div className="text-[9px] font-medium text-slate-500">
                  Use By
                </div>
                <div className="text-[10px] font-semibold text-slate-900">
                  {useByOverride.trim() || selectedBatch.useByDate}
                </div>
              </div>
            </div>

            <div className="mt-2 text-[9.5px] leading-relaxed text-slate-700">
              <span className="font-bold text-slate-900">Ingredients:</span>{" "}
              {selectedProduct.ingredients}{" "}
              <span className="font-bold text-slate-900">Allergen:</span>{" "}
              {selectedProduct.allergen}
            </div>

            <div className="mt-2.5 flex items-end justify-between gap-2 border-t border-slate-100 pt-2">
              <div>
                <div className="text-[9px] font-medium text-slate-500">
                  FSSAI Lic. No.
                </div>
                <div className="font-mono text-[10px] font-semibold text-slate-800">
                  {COMPANY_INFO.fssaiLicense}
                </div>
              </div>
              <Ean13Barcode code={selectedProduct.ean13} />
            </div>
          </div>
        ))}
      </div>
    )}
    </>
  );
}
