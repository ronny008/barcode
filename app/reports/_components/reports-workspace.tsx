"use client";

import React, { useState } from "react";
import { Menu, X, CheckCircle2 } from "lucide-react";
import {
  NavSection,
  QuickPrintSidebar,
} from "@/app/quick-print/_components/sidebar";
import { downloadCsvSheet } from "@/lib/export-csv";

const PRINTER_UTILIZATION = [
  {
    name: "Zebra ZD421 (ZPL)",
    labels: "11,480 labels (62%)",
    percent: 62,
    barColor: "bg-[#0F294A]",
  },
  {
    name: "TSC TE244 (TSPL)",
    labels: "5,910 labels (32%)",
    percent: 32,
    barColor: "bg-slate-600",
  },
  {
    name: "PDF Batch Exports",
    labels: "1,030 labels (6%)",
    percent: 6,
    barColor: "bg-slate-400",
  },
];

const MOST_USED_TEMPLATES = [
  {
    name: "FSSAI Food Pack — 75×50 mm",
    meta: "v2.4 • Default",
    count: "12,640",
  },
  {
    name: "Bakery Pouch — 50×30 mm",
    meta: "v1.8",
    count: "4,820",
  },
  {
    name: "Master Carton — 100×75 mm",
    meta: "v1.2",
    count: "960",
  },
];

export function ReportsWorkspace() {
  const [activeNav, setActiveNav] = useState<NavSection>("reports");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  return (
    <div className="flex min-h-screen w-full bg-[#F4F6F9] text-slate-900 print:block print:bg-white">
      {/* Desktop Sidebar */}
      <div className="hidden lg:block print:hidden">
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
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-5 py-3 lg:px-7 print:hidden">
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
                Reports
              </h1>
              <span className="text-[13px] text-slate-500">
                Label metering, printer utilization, and batch compliance
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3.5">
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
          <div className="mx-5 mt-4 flex items-center justify-between rounded-[8px] border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-[13px] font-medium text-emerald-800 lg:mx-7 print:hidden">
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
        <main className="mx-auto w-full max-w-[1440px] flex-1 space-y-5 p-5 lg:p-7 print:p-0">
          {/* Print-only PDF Report Header */}
          <div className="hidden border-b border-slate-300 pb-4 print:block">
            <div className="flex items-baseline justify-between">
              <div>
                <h1 className="text-[20px] font-bold text-slate-950">
                  LabelCraft Pro — 30-Day Compliance &amp; Metering Report
                </h1>
                <p className="mt-0.5 text-[12px] text-slate-600">
                  Boulangerie &amp; Co. (BLR-01) • FSSAI: 11524036000842
                </p>
              </div>
              <div className="text-right text-[11.5px] text-slate-600">
                <div>Period: 01 Nov – 01 Dec 2026</div>
                <div>Generated by: Aarav Mehta</div>
              </div>
            </div>
          </div>

          {/* Period & Export Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
            <div className="text-[13px] font-medium text-slate-700">
              Period: Last 30 Days (01 Nov – 01 Dec 2026)
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  downloadCsvSheet(
                    "labelcraft-30d-metering-report.csv",
                    ["Section", "Metric / Item", "Value", "Notes"],
                    [
                      ["Summary", "Labels Generated", 19240, "PDF + ZPL + TSPL"],
                      ["Summary", "Physically Printed", 18420, "95.7% confirmed"],
                      ["Summary", "Reprints & Failures", 312, "1.6% waste rate"],
                      ["Summary", "API Requests", 4180, "POS & ERP sync"],
                      ...PRINTER_UTILIZATION.map((p) => [
                        "Printer Utilization (30d)",
                        p.name,
                        p.labels,
                        `${p.percent}%`,
                      ]),
                      ...MOST_USED_TEMPLATES.map((t) => [
                        "Most-Used Templates",
                        t.name,
                        t.count,
                        t.meta,
                      ]),
                    ]
                  );
                  showToast("Downloaded labelcraft-30d-metering-report.csv");
                }}
                className="h-8.5 rounded-[8px] border border-slate-200 bg-white px-3.5 text-[12.5px] font-medium text-slate-700 transition-colors hover:bg-slate-50"
              >
                Export Excel
              </button>
              <button
                type="button"
                onClick={() => {
                  showToast("Opening PDF print preview for 30-day report...");
                  window.setTimeout(() => {
                    window.print();
                  }, 80);
                }}
                className="h-8.5 rounded-[8px] bg-[#0F294A] px-3.5 text-[12.5px] font-semibold text-white shadow-xs transition-colors hover:bg-[#163863]"
              >
                Export PDF
              </button>
            </div>
          </div>

          {/* 4 KPI Summary Cards */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-[12px] border border-slate-200 bg-white px-5 py-4 shadow-xs">
              <div className="text-[12.5px] font-medium text-slate-500">
                Labels Generated
              </div>
              <div className="mt-2 text-[26px] leading-none font-bold tracking-tight text-slate-950">
                19,240
              </div>
              <div className="mt-2 font-mono text-[11px] text-slate-500">
                PDF + ZPL + TSPL
              </div>
            </div>

            <div className="rounded-[12px] border border-slate-200 bg-white px-5 py-4 shadow-xs">
              <div className="text-[12.5px] font-medium text-slate-500">
                Physically Printed
              </div>
              <div className="mt-2 text-[26px] leading-none font-bold tracking-tight text-emerald-600">
                18,420
              </div>
              <div className="mt-2 text-[11.5px] text-slate-500">
                95.7% confirmed
              </div>
            </div>

            <div className="rounded-[12px] border border-slate-200 bg-white px-5 py-4 shadow-xs">
              <div className="text-[12.5px] font-medium text-slate-500">
                Reprints &amp; Failures
              </div>
              <div className="mt-2 text-[26px] leading-none font-bold tracking-tight text-amber-600">
                312
              </div>
              <div className="mt-2 text-[11.5px] text-slate-500">
                1.6% waste rate
              </div>
            </div>

            <div className="rounded-[12px] border border-slate-200 bg-white px-5 py-4 shadow-xs">
              <div className="text-[12.5px] font-medium text-slate-500">
                API Requests
              </div>
              <div className="mt-2 text-[26px] leading-none font-bold tracking-tight text-slate-950">
                4,180
              </div>
              <div className="mt-2 text-[11.5px] text-slate-500">
                POS &amp; ERP sync
              </div>
            </div>
          </section>

          {/* 2-Column Analytics Cards */}
          <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {/* Printer Utilization (30d) */}
            <div className="rounded-[12px] border border-slate-200 bg-white p-5 shadow-xs">
              <h2 className="text-[15px] font-semibold text-slate-900">
                Printer Utilization (30d)
              </h2>

              <div className="mt-5 space-y-5">
                {PRINTER_UTILIZATION.map((item) => (
                  <div key={item.name}>
                    <div className="flex items-center justify-between text-[12.5px]">
                      <span className="font-medium text-slate-800">
                        {item.name}
                      </span>
                      <span className="font-mono text-[12px] text-slate-600">
                        {item.labels}
                      </span>
                    </div>
                    <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full ${item.barColor}`}
                        style={{ width: `${item.percent}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Most-Used Label Templates */}
            <div className="rounded-[12px] border border-slate-200 bg-white p-5 shadow-xs">
              <h2 className="text-[15px] font-semibold text-slate-900">
                Most-Used Label Templates
              </h2>

              <div className="mt-3 divide-y divide-slate-100">
                {MOST_USED_TEMPLATES.map((tpl) => (
                  <div
                    key={tpl.name}
                    className="flex items-center justify-between py-3.5 first:pt-2 last:pb-1"
                  >
                    <div>
                      <div className="text-[13.5px] font-semibold text-slate-900">
                        {tpl.name}
                      </div>
                      <div className="mt-0.5 font-mono text-[11.5px] text-slate-500">
                        {tpl.meta}
                      </div>
                    </div>
                    <div className="font-mono text-[13.5px] font-bold text-slate-900">
                      {tpl.count}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
