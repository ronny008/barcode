"use client";

import React, { useState } from "react";
import { KeyRound, Menu, X, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  NavSection,
  QuickPrintSidebar,
} from "@/app/quick-print/_components/sidebar";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  ConfiguredPrinter,
  DesktopAgent,
  INITIAL_AGENTS,
  INITIAL_PRINTERS,
} from "./printers-data";

export function PrintersAgentsWorkspace() {
  const [activeNav, setActiveNav] = useState<NavSection>("printers-agents");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [agents] = useState<DesktopAgent[]>(INITIAL_AGENTS);
  const [printers, setPrinters] =
    useState<ConfiguredPrinter[]>(INITIAL_PRINTERS);
  const [pairModalOpen, setPairModalOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  const handleSetDefault = (id: string) => {
    setPrinters((prev) =>
      prev.map((p) => ({ ...p, isDefault: p.id === id }))
    );
    const target = printers.find((p) => p.id === id);
    if (target) {
      showToast(`Set ${target.name} as default printer`);
    }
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
                Printers &amp; Agents
              </h1>
              <span className="text-[13px] text-slate-500">
                Capability-based printer profiles and Windows desktop agent
                pairing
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
        <main className="mx-auto w-full max-w-[1440px] flex-1 space-y-6 p-5 lg:p-7">
          {/* Section 1: Registered Desktop Printing Agents */}
          <section>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-[14.5px] font-semibold text-slate-900">
                Registered Desktop Printing Agents
              </h2>
              <button
                type="button"
                onClick={() => setPairModalOpen(true)}
                className="inline-flex h-9 items-center gap-2 rounded-[8px] bg-[#0F294A] px-3.5 text-[12.5px] font-semibold text-white shadow-xs transition-colors hover:bg-[#163863]"
              >
                <KeyRound className="size-3.5" />
                <span>Pair Desktop Agent</span>
              </button>
            </div>

            <div className="mt-3.5 grid grid-cols-1 gap-4 md:grid-cols-2">
              {agents.length === 0 ? (
                <div className="col-span-full rounded-[12px] border border-dashed border-slate-200 bg-white py-8 text-center text-[13px] text-slate-500">
                  No desktop printing agents paired yet. Click{" "}
                  <span className="font-semibold text-slate-800">
                    Pair Desktop Agent
                  </span>{" "}
                  to connect a Windows workstation.
                </div>
              ) : (
                agents.map((agent) => (
                <div
                  key={agent.id}
                  className="flex items-center justify-between gap-4 rounded-[12px] border border-slate-200 bg-white px-5 py-4 shadow-xs"
                >
                  <div>
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-[13.5px] font-bold text-slate-900">
                        {agent.name}
                      </span>
                      <span
                        className={cn(
                          "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                          agent.status === "Online"
                            ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80"
                            : "bg-slate-100 text-slate-600 ring-1 ring-slate-200"
                        )}
                      >
                        {agent.status}
                      </span>
                    </div>
                    <div className="mt-1.5 text-[12px] text-slate-500">
                      {agent.details}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      showToast(
                        agent.actionLabel === "Discover"
                          ? `Scanning USB & LAN printers on ${agent.name}...`
                          : `Opened agent logs for ${agent.name}`
                      )
                    }
                    className="h-8 shrink-0 rounded-[7px] border border-slate-200 bg-white px-3 text-[12px] font-medium text-slate-700 transition-colors hover:bg-slate-50"
                  >
                    {agent.actionLabel}
                  </button>
                </div>
              ))
              )}
            </div>
          </section>

          {/* Section 2: Configured Thermal & Receipt Printers */}
          <section>
            <h2 className="text-[14.5px] font-semibold text-slate-900">
              Configured Thermal &amp; Receipt Printers
            </h2>

            <div className="mt-3.5 grid grid-cols-1 gap-4 md:grid-cols-3">
              {printers.length === 0 ? (
                <div className="col-span-full rounded-[12px] border border-dashed border-slate-200 bg-white py-8 text-center text-[13px] text-slate-500">
                  No thermal or receipt printers configured yet.
                </div>
              ) : (
                printers.map((printer) => (
                <div
                  key={printer.id}
                  onClick={() => handleSetDefault(printer.id)}
                  className={cn(
                    "flex cursor-pointer flex-col justify-between rounded-[12px] border bg-white p-5 shadow-xs transition-all",
                    printer.isDefault
                      ? "border-blue-500 ring-1 ring-blue-500/20"
                      : "border-slate-200 hover:border-slate-300"
                  )}
                >
                  <div>
                    {/* Header Row */}
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-[15px] font-bold text-slate-950">
                        {printer.name}
                      </h3>
                      <span
                        className={cn(
                          "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                          printer.status === "Ready"
                            ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80"
                            : "bg-amber-50 text-amber-700 ring-1 ring-amber-200/80"
                        )}
                      >
                        {printer.status}
                      </span>
                    </div>

                    {/* Capability Badges */}
                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      <span className="rounded-[5px] bg-blue-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-blue-700">
                        {printer.language}
                      </span>
                      <span className="rounded-[5px] bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-700">
                        {printer.dpi}
                      </span>
                      <span className="rounded-[5px] bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-700">
                        {printer.connection}
                      </span>
                      {printer.isDefault && (
                        <span className="rounded-[5px] bg-[#0F294A] px-2 py-0.5 text-[11px] font-semibold text-white">
                          Default
                        </span>
                      )}
                    </div>

                    {/* Media Summary */}
                    <p className="mt-3 text-[12px] leading-relaxed text-slate-500">
                      {printer.mediaSummary}
                    </p>
                  </div>

                  {/* Card Footer */}
                  <div
                    className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        showToast(
                          printer.leftAction === "Calibrate"
                            ? `Sent media calibration command to ${printer.name}`
                            : `Opened profile settings for ${printer.name}`
                        )
                      }
                      className="text-[12.5px] font-semibold text-slate-700 hover:text-slate-950"
                    >
                      {printer.leftAction}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        showToast(`Test label sent to ${printer.name}`)
                      }
                      className="text-[12.5px] font-semibold text-blue-600 hover:text-blue-800 hover:underline"
                    >
                      Test Print
                    </button>
                  </div>
                </div>
              ))
              )}
            </div>
          </section>
        </main>
      </div>

      {/* Pair Desktop Agent Modal */}
      {pairModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-sm rounded-[12px] border border-slate-200 bg-white p-5 shadow-lg">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-[15px] font-bold text-slate-900">
                Pair Desktop Agent
              </h2>
              <button
                type="button"
                onClick={() => setPairModalOpen(false)}
                className="rounded-[6px] p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close modal"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-center">
              <p className="text-[12.5px] text-slate-600">
                Enter this one-time pairing code in the Windows LabelCraft
                Desktop Agent:
              </p>
              <div className="rounded-[8px] border border-blue-200 bg-[#EFF6FF] py-3 font-mono text-[22px] font-bold tracking-[0.2em] text-[#0F294A]">
                LCP-8429
              </div>
              <p className="text-[11px] text-slate-400">
                Expires in 10 minutes • Branch BLR-01
              </p>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPairModalOpen(false)}
                className="h-9 rounded-[8px] border border-slate-200 px-4 text-[12.5px] font-medium text-slate-700 hover:bg-slate-50"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  setPairModalOpen(false);
                  showToast("Pairing code LCP-8429 copied to clipboard");
                }}
                className="h-9 rounded-[8px] bg-[#0F294A] px-4 text-[12.5px] font-semibold text-white hover:bg-[#163863]"
              >
                Copy Code
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
