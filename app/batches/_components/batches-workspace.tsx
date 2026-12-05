"use client";

import React, {
  useDeferredValue,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Search,
  ChevronDown,
  Download,
  Plus,
  Menu,
  X,
  CheckCircle2,
  Printer,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  NavSection,
  QuickPrintSidebar,
} from "@/app/quick-print/_components/sidebar";
import { ThemeToggle } from "@/components/theme-toggle";
import { BatchRecord, BatchStatus, INITIAL_BATCHES } from "./batches-data";
import { INITIAL_QUEUE_JOBS } from "@/app/print-queue/_components/queue-data";
import { downloadCsvSheet } from "@/lib/export-csv";
import {
  getBatchesSnapshot,
  getQueueSnapshot,
  saveBatches,
  subscribeProducts,
} from "@/lib/product-store";

type ExpiryWindow =
  | "All Expiry Windows"
  | "Near Expiry (≤ 4 days)"
  | "Expiring"
  | "Fresh";

export function BatchesWorkspace() {
  const [activeNav, setActiveNav] = useState<NavSection>("batches");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const batches = useSyncExternalStore(
    subscribeProducts,
    () => getBatchesSnapshot(INITIAL_BATCHES),
    () => INITIAL_BATCHES
  );
  const setBatches = (
    updater: BatchRecord[] | ((prev: BatchRecord[]) => BatchRecord[])
  ) => {
    const current = getBatchesSnapshot(INITIAL_BATCHES);
    const next = typeof updater === "function" ? updater(current) : updater;
    saveBatches(next);
  };

  const queueJobs = useSyncExternalStore(
    subscribeProducts,
    () => getQueueSnapshot(INITIAL_QUEUE_JOBS),
    () => INITIAL_QUEUE_JOBS
  );

  const [searchQuery, setSearchQuery] = useState("");
  const deferredSearch = useDeferredValue(searchQuery);
  const [expiryFilter, setExpiryFilter] =
    useState<ExpiryWindow>("All Expiry Windows");
  const [toast, setToast] = useState<string | null>(null);
  const [historyBatch, setHistoryBatch] = useState<BatchRecord | null>(null);

  // Create Batch modal
  const [createOpen, setCreateOpen] = useState(false);
  const [batchNo, setBatchNo] = useState("B-261204-A");
  const [productName, setProductName] = useState("Artisan Sourdough Loaf");
  const [sku, setSku] = useState("BAK-SD-400");
  const [weight, setWeight] = useState("400 g");
  const [mfgDate, setMfgDate] = useState("04 Dec 2026");
  const [useByDate, setUseByDate] = useState("08 Dec 2026");
  const [qty, setQty] = useState("150");
  const [mrp, setMrp] = useState("180.00");
  const [batchStatus, setBatchStatus] = useState<BatchStatus>("4 days left");

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  const nearExpiryCount = useMemo(
    () => batches.filter((b) => b.isNearExpiry).length,
    [batches]
  );

  const filteredBatches = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();
    return batches.filter((b) => {
      const matchesQuery =
        !q ||
        b.batchNo.toLowerCase().includes(q) ||
        b.sku.toLowerCase().includes(q) ||
        b.productName.toLowerCase().includes(q);

      const matchesWindow =
        expiryFilter === "All Expiry Windows" ||
        (expiryFilter === "Near Expiry (≤ 4 days)" && b.isNearExpiry) ||
        (expiryFilter === "Expiring" && b.status === "Expiring") ||
        (expiryFilter === "Fresh" && b.status === "Fresh");

      return matchesQuery && matchesWindow;
    });
  }, [batches, deferredSearch, expiryFilter]);

  const handleToggleNearExpiryFilter = () => {
    setExpiryFilter((prev) =>
      prev === "Near Expiry (≤ 4 days)"
        ? "All Expiry Windows"
        : "Near Expiry (≤ 4 days)"
    );
  };

  const handleCreateBatch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!batchNo.trim() || !productName.trim()) return;
    const newBatch: BatchRecord = {
      id: `${batchNo.trim().toLowerCase()}-${batches.length + 1}`,
      batchNo: batchNo.trim().toUpperCase(),
      productName: productName.trim(),
      sku: sku.trim().toUpperCase(),
      weight: weight.trim(),
      mfgDate: mfgDate.trim(),
      useByDate: useByDate.trim(),
      qty: Math.max(1, parseInt(qty, 10) || 100),
      mrp: mrp.trim(),
      status: batchStatus,
      isNearExpiry: batchStatus !== "Fresh",
    };
    setBatches((prev) => [newBatch, ...prev]);
    setCreateOpen(false);
    showToast(`Created batch ${newBatch.batchNo} (${newBatch.qty} units)`);
  };

  const historyJobs = useMemo(() => {
    if (!historyBatch) return [];
    const code = historyBatch.batchNo.toLowerCase();
    return queueJobs.filter((j) =>
      j.batchAndSize.toLowerCase().includes(code)
    );
  }, [historyBatch, queueJobs]);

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
                Batches
              </h1>
              <span className="text-[13px] text-slate-500">
                Production batches, expiry tracking, and batch-wise label
                printing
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
          {/* Near-Expiry Alert Banner */}
          {nearExpiryCount > 0 && (
            <section className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-amber-200 bg-[#FEF6E7] px-4 py-3">
              <div className="flex items-center gap-2.5 text-[13px] font-medium text-amber-900">
                <AlertTriangle className="size-4 shrink-0 text-amber-600" />
                <span>
                  {nearExpiryCount} production batches expire within 4 days —
                  review and prioritize dispatch or reprint shelf-life labels.
                </span>
              </div>
              <button
                type="button"
                onClick={handleToggleNearExpiryFilter}
                className={cn(
                  "h-8 rounded-[7px] border px-3 text-[12px] font-semibold transition-colors",
                  expiryFilter === "Near Expiry (≤ 4 days)"
                    ? "border-amber-500 bg-amber-600 text-white"
                    : "border-amber-300 bg-white text-amber-900 hover:bg-amber-50"
                )}
              >
                {expiryFilter === "Near Expiry (≤ 4 days)"
                  ? "Showing Near Expiry"
                  : "Filter Near Expiry"}
              </button>
            </section>
          )}

          {/* Filter & Action Toolbar */}
          <section className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-slate-200 bg-white p-3.5 shadow-xs">
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative w-full sm:w-[270px]">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search batch number or SKU..."
                  className="h-9.5 w-full rounded-[8px] border border-slate-200 bg-white pr-3 pl-9 text-[13px] text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 focus:outline-none"
                />
              </div>

              <div className="relative">
                <select
                  value={expiryFilter}
                  onChange={(e) =>
                    setExpiryFilter(e.target.value as ExpiryWindow)
                  }
                  className="h-9.5 appearance-none rounded-[8px] border border-slate-200 bg-white pr-8 pl-3 text-[12.5px] font-medium text-slate-700 focus:border-blue-500 focus:outline-none"
                  aria-label="Filter by expiry window"
                >
                  <option value="All Expiry Windows">All Expiry Windows</option>
                  <option value="Near Expiry (≤ 4 days)">
                    Near Expiry (≤ 4 days)
                  </option>
                  <option value="Expiring">Expiring</option>
                  <option value="Fresh">Fresh</option>
                </select>
                <ChevronDown className="pointer-events-none absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2 text-slate-500" />
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  downloadCsvSheet(
                    "batches-expiry-report.csv",
                    [
                      "Batch No.",
                      "Product",
                      "SKU",
                      "Weight",
                      "Mfg. Date",
                      "Use By / Expiry",
                      "Qty",
                      "Batch MRP",
                      "Status",
                    ],
                    filteredBatches.map((b) => [
                      b.batchNo,
                      b.productName,
                      b.sku,
                      b.weight,
                      b.mfgDate,
                      b.useByDate,
                      b.qty,
                      `₹${b.mrp}`,
                      b.status,
                    ])
                  );
                  showToast(
                    `Downloaded batches-expiry-report.csv (${filteredBatches.length} batches)`
                  );
                }}
                className="inline-flex h-9.5 items-center gap-1.5 rounded-[8px] border border-slate-200 bg-white px-3.5 text-[12.5px] font-medium text-slate-700 transition-colors hover:bg-slate-50"
              >
                <Download className="size-3.5 text-slate-500" />
                <span>Export Report</span>
              </button>

              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="inline-flex h-9.5 items-center gap-1.5 rounded-[8px] bg-[#0F294A] px-4 text-[12.5px] font-semibold text-white shadow-xs transition-colors hover:bg-[#163863]"
              >
                <Plus className="size-3.5" />
                <span>Create Batch</span>
              </button>
            </div>
          </section>

          {/* Batches Table */}
          <section className="overflow-hidden rounded-[12px] border border-slate-200 bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-[13px]">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-[11.5px] font-semibold text-slate-500">
                    <th className="py-3 pr-4 pl-5 font-semibold">Batch No.</th>
                    <th className="py-3 pr-4 font-semibold">Product</th>
                    <th className="py-3 pr-4 font-semibold">Mfg. Date</th>
                    <th className="py-3 pr-4 font-semibold">Use By / Expiry</th>
                    <th className="py-3 pr-4 font-semibold">Qty</th>
                    <th className="py-3 pr-4 font-semibold">Batch MRP</th>
                    <th className="py-3 pr-4 font-semibold">Status</th>
                    <th className="py-3 pr-5 text-right font-semibold">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredBatches.length === 0 ? (
                    <tr>
                      <td
                        colSpan={8}
                        className="py-10 text-center text-[13px] text-slate-500"
                      >
                        No batches match your search or expiry filter.
                      </td>
                    </tr>
                  ) : (
                    filteredBatches.map((batch) => (
                      <tr
                        key={batch.id}
                        className="transition-colors hover:bg-slate-50/70"
                      >
                        <td className="py-3.5 pr-4 pl-5 font-mono text-[12.5px] font-semibold text-slate-900">
                          {batch.batchNo}
                        </td>

                        <td className="py-3.5 pr-4">
                          <div className="text-[13.5px] font-semibold text-slate-900">
                            {batch.productName}
                          </div>
                          <div className="mt-0.5 font-mono text-[11px] text-slate-500">
                            {batch.sku} • {batch.weight}
                          </div>
                        </td>

                        <td className="py-3.5 pr-4 text-[12.5px] text-slate-700">
                          {batch.mfgDate}
                        </td>

                        <td className="py-3.5 pr-4 text-[12.5px] font-medium text-slate-900">
                          {batch.useByDate}
                        </td>

                        <td className="py-3.5 pr-4 font-mono text-[12.5px] font-semibold text-slate-900">
                          {batch.qty}
                        </td>

                        <td className="py-3.5 pr-4 font-mono text-[12.5px] text-slate-800">
                          ₹{batch.mrp}
                        </td>

                        <td className="py-3.5 pr-4">
                          <span
                            className={cn(
                              "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                              (batch.status === "4 days left" ||
                                batch.status === "3 days left") &&
                                "bg-amber-50 text-amber-700 ring-1 ring-amber-200/80",
                              batch.status === "Expiring" &&
                                "bg-rose-50 text-rose-700 ring-1 ring-rose-200/80",
                              batch.status === "Fresh" &&
                                "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80"
                            )}
                          >
                            {batch.status}
                          </span>
                        </td>

                        <td className="py-3.5 pr-5 text-right">
                          <div className="inline-flex items-center gap-3">
                            <Link
                              href={`/?sku=${encodeURIComponent(batch.sku)}&batch=${encodeURIComponent(batch.batchNo)}`}
                              className="text-[12.5px] font-semibold text-blue-600 hover:text-blue-800 hover:underline"
                            >
                              Print Batch
                            </Link>
                            <button
                              type="button"
                              onClick={() => setHistoryBatch(batch)}
                              className="text-[12.5px] font-semibold text-slate-600 hover:text-slate-900 hover:underline"
                            >
                              History
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </main>
      </div>

      {/* Create Batch Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-[12px] border border-slate-200 bg-white p-5 shadow-lg">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-[15px] font-bold text-slate-900">
                Create Production Batch
              </h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-[6px] p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close modal"
              >
                <X className="size-4" />
              </button>
            </div>

            <form onSubmit={handleCreateBatch} className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] font-medium text-slate-700">
                    Batch No.
                  </label>
                  <input
                    type="text"
                    required
                    value={batchNo}
                    onChange={(e) => setBatchNo(e.target.value)}
                    className="mt-1 h-9 w-full rounded-[8px] border border-slate-200 px-3 font-mono text-[12.5px] focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-slate-700">
                    SKU
                  </label>
                  <input
                    type="text"
                    required
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    className="mt-1 h-9 w-full rounded-[8px] border border-slate-200 px-3 font-mono text-[12.5px] focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] font-medium text-slate-700">
                    Product Name
                  </label>
                  <input
                    type="text"
                    required
                    value={productName}
                    onChange={(e) => setProductName(e.target.value)}
                    className="mt-1 h-9 w-full rounded-[8px] border border-slate-200 px-3 text-[13px] focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-slate-700">
                    Weight
                  </label>
                  <input
                    type="text"
                    value={weight}
                    onChange={(e) => setWeight(e.target.value)}
                    className="mt-1 h-9 w-full rounded-[8px] border border-slate-200 px-3 text-[13px] focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] font-medium text-slate-700">
                    Mfg. Date
                  </label>
                  <input
                    type="text"
                    value={mfgDate}
                    onChange={(e) => setMfgDate(e.target.value)}
                    className="mt-1 h-9 w-full rounded-[8px] border border-slate-200 px-3 text-[13px] focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-slate-700">
                    Use By / Expiry
                  </label>
                  <input
                    type="text"
                    value={useByDate}
                    onChange={(e) => setUseByDate(e.target.value)}
                    className="mt-1 h-9 w-full rounded-[8px] border border-slate-200 px-3 text-[13px] focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[12px] font-medium text-slate-700">
                    Quantity
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={qty}
                    onChange={(e) => setQty(e.target.value)}
                    className="mt-1 h-9 w-full rounded-[8px] border border-slate-200 px-3 font-mono text-[12.5px] focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-slate-700">
                    Batch MRP (₹)
                  </label>
                  <input
                    type="text"
                    value={mrp}
                    onChange={(e) => setMrp(e.target.value)}
                    className="mt-1 h-9 w-full rounded-[8px] border border-slate-200 px-3 font-mono text-[12.5px] focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-slate-700">
                    Status
                  </label>
                  <select
                    value={batchStatus}
                    onChange={(e) =>
                      setBatchStatus(e.target.value as BatchStatus)
                    }
                    className="mt-1 h-9 w-full rounded-[8px] border border-slate-200 bg-white px-2 text-[12.5px] focus:border-blue-500 focus:outline-none"
                  >
                    <option value="4 days left">4 days left</option>
                    <option value="3 days left">3 days left</option>
                    <option value="Expiring">Expiring</option>
                    <option value="Fresh">Fresh</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="h-9 rounded-[8px] border border-slate-200 px-4 text-[12.5px] font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-9 rounded-[8px] bg-[#0F294A] px-4 text-[12.5px] font-semibold text-white hover:bg-[#163863]"
                >
                  Create Batch
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Batch History Modal */}
      {historyBatch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-lg rounded-[12px] border border-slate-200 bg-white p-5 shadow-lg">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-[15px] font-bold text-slate-900">
                  Batch Print History —{" "}
                  <span className="font-mono">{historyBatch.batchNo}</span>
                </h2>
                <p className="text-[12px] text-slate-500">
                  {historyBatch.productName} ({historyBatch.sku})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHistoryBatch(null)}
                className="rounded-[6px] p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close modal"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-3 rounded-[8px] bg-slate-50 p-3 text-[12px]">
              <div>
                <div className="text-slate-500">Mfg. Date</div>
                <div className="mt-0.5 font-semibold text-slate-900">
                  {historyBatch.mfgDate}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Use By</div>
                <div className="mt-0.5 font-semibold text-slate-900">
                  {historyBatch.useByDate}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Batch Qty</div>
                <div className="mt-0.5 font-mono font-semibold text-slate-900">
                  {historyBatch.qty} units
                </div>
              </div>
            </div>

            <div className="mt-4">
              <div className="text-[12px] font-semibold text-slate-700">
                Print Jobs ({historyJobs.length})
              </div>
              {historyJobs.length === 0 ? (
                <div className="mt-2 rounded-[8px] border border-dashed border-slate-200 py-5 text-center text-[12.5px] text-slate-500">
                  No print jobs recorded yet for {historyBatch.batchNo}.
                </div>
              ) : (
                <div className="mt-2 divide-y divide-slate-100 rounded-[8px] border border-slate-200">
                  {historyJobs.map((job, idx) => (
                    <div
                      key={`${job.id}-${idx}`}
                      className="flex items-center justify-between px-3 py-2.5 text-[12.5px]"
                    >
                      <div>
                        <span className="font-mono font-semibold text-slate-800">
                          {job.id}
                        </span>{" "}
                        <span className="text-slate-500">
                          • {job.printerAndAgent}
                        </span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono text-slate-700">
                          {job.copies} copies
                        </span>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10.5px] font-semibold text-slate-700">
                          {job.state}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setHistoryBatch(null)}
                className="h-9 rounded-[8px] border border-slate-200 px-4 text-[12.5px] font-medium text-slate-700 hover:bg-slate-50"
              >
                Close
              </button>
              <Link
                href={`/?sku=${encodeURIComponent(historyBatch.sku)}&batch=${encodeURIComponent(historyBatch.batchNo)}`}
                className="inline-flex h-9 items-center gap-1.5 rounded-[8px] bg-[#0F294A] px-4 text-[12.5px] font-semibold text-white hover:bg-[#163863]"
              >
                <Printer className="size-3.5" />
                <span>Print Batch</span>
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
