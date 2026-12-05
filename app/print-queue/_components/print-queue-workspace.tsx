"use client";

import React, { useMemo, useState, useSyncExternalStore } from "react";
import { Menu, X, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  NavSection,
  QuickPrintSidebar,
} from "@/app/quick-print/_components/sidebar";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  getNextPrintJobId,
  getQueueSnapshot,
  saveQueueJobs,
  subscribeProducts,
} from "@/lib/product-store";
import { INITIAL_QUEUE_JOBS, QueueJob } from "./queue-data";

export function PrintQueueWorkspace() {
  const [activeNav, setActiveNav] = useState<NavSection>("print-queue");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const jobs = useSyncExternalStore(
    subscribeProducts,
    () => getQueueSnapshot(INITIAL_QUEUE_JOBS),
    () => INITIAL_QUEUE_JOBS
  );
  const setJobs = (updater: QueueJob[] | ((prev: QueueJob[]) => QueueJob[])) => {
    const current = getQueueSnapshot(INITIAL_QUEUE_JOBS);
    const next = typeof updater === "function" ? updater(current) : updater;
    saveQueueJobs(next);
  };
  const [queuePaused, setQueuePaused] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  const activeCount = useMemo(
    () =>
      jobs.filter(
        (j) => j.state === "Processing" || j.state === "Submitted"
      ).length,
    [jobs]
  );

  const submittedCount = useMemo(
    () => jobs.filter((j) => j.state === "Submitted").length,
    [jobs]
  );

  const failedCount = useMemo(
    () => jobs.filter((j) => j.state === "Failed").length,
    [jobs]
  );

  const handleCancel = (job: QueueJob) => {
    setJobs((prev) =>
      prev.map((j) =>
        j.id === job.id ? { ...j, state: "Cancelled" } : j
      )
    );
    showToast(`Cancelled job ${job.id}`);
  };

  const handleReprint = (job: QueueJob) => {
    const nextId = getNextPrintJobId(INITIAL_QUEUE_JOBS);
    const newJob: QueueJob = {
      ...job,
      id: nextId,
      state: "Submitted",
    };
    setJobs((prev) => [newJob, ...prev]);
    showToast(`Reprint queued as ${nextId} (${job.copies} copies)`);
  };

  const handleRetry = (job: QueueJob) => {
    setJobs((prev) =>
      prev.map((j) =>
        j.id === job.id
          ? {
              ...j,
              state: "Submitted",
              printerAndAgent: "TSC TE244 (WIN-PACK-01)",
            }
          : j
      )
    );
    showToast(`Retrying job ${job.id} on TSC TE244`);
  };

  const handleTogglePause = () => {
    setQueuePaused((prev) => {
      const next = !prev;
      showToast(
        next
          ? "Print queue paused on WIN-PACK-01"
          : "Print queue resumed on WIN-PACK-01"
      );
      return next;
    });
  };

  return (
    <div className="flex min-h-screen w-full bg-[#F4F6F9] text-slate-900">
      {/* Desktop Sidebar */}
      <div className="hidden lg:block">
        <QuickPrintSidebar
          activeNav={activeNav}
          onSelectNav={setActiveNav}
          queueCount={activeCount}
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
              queueCount={activeCount}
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
                Print Queue
              </h1>
              <span className="text-[13px] text-slate-500">
                Track job states, retry failures, and verify physical completion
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
          {/* 4 KPI Summary Cards */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-[12px] border border-slate-200 bg-white px-5 py-4 shadow-xs">
              <div className="text-[12.5px] font-medium text-slate-500">
                Active / Queued
              </div>
              <div className="mt-2 text-[26px] leading-none font-bold tracking-tight text-blue-600">
                {activeCount}
              </div>
            </div>

            <div className="rounded-[12px] border border-slate-200 bg-white px-5 py-4 shadow-xs">
              <div className="text-[12.5px] font-medium text-slate-500">
                Submitted (Unconfirmed)
              </div>
              <div className="mt-2 text-[26px] leading-none font-bold tracking-tight text-amber-600">
                {submittedCount}
              </div>
            </div>

            <div className="rounded-[12px] border border-slate-200 bg-white px-5 py-4 shadow-xs">
              <div className="text-[12.5px] font-medium text-slate-500">
                Physically Printed Today
              </div>
              <div className="mt-2 text-[26px] leading-none font-bold tracking-tight text-emerald-600">
                {jobs
                  .filter((j) => j.state === "Printed")
                  .reduce((sum, j) => sum + j.copies, 0)
                  .toLocaleString()}
              </div>
            </div>

            <div className="rounded-[12px] border border-slate-200 bg-white px-5 py-4 shadow-xs">
              <div className="text-[12.5px] font-medium text-slate-500">
                Failed / Dead-Letter
              </div>
              <div className="mt-2 text-[26px] leading-none font-bold tracking-tight text-rose-600">
                {failedCount}
              </div>
            </div>
          </section>

          {/* Delivery Tracking Banner */}
          <section className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-slate-200 bg-white px-4 py-3 shadow-xs">
            <p className="text-[12.5px] text-slate-600">
              <span className="font-semibold text-slate-900">
                Delivery tracking:
              </span>{" "}
              &ldquo;Submitted&rdquo; confirms OS spooler handoff;
              &ldquo;Printed&rdquo; confirms physical sensor completion from the
              desktop agent.
            </p>
            <button
              type="button"
              onClick={handleTogglePause}
              className={cn(
                "h-8 rounded-[7px] border px-3 text-[12px] font-semibold transition-colors",
                queuePaused
                  ? "border-amber-400 bg-amber-50 text-amber-800 hover:bg-amber-100"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              )}
            >
              {queuePaused ? "Resume Queue" : "Pause Queue"}
            </button>
          </section>

          {/* Print Queue Table */}
          <section className="overflow-hidden rounded-[12px] border border-slate-200 bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-[13px]">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-[11.5px] font-semibold text-slate-500">
                    <th className="py-3 pr-4 pl-5 font-semibold">Job ID</th>
                    <th className="py-3 pr-4 font-semibold">
                      Product &amp; Batch
                    </th>
                    <th className="py-3 pr-4 font-semibold">
                      Printer &amp; Agent
                    </th>
                    <th className="py-3 pr-4 font-semibold">Copies</th>
                    <th className="py-3 pr-4 font-semibold">Priority</th>
                    <th className="py-3 pr-4 font-semibold">State</th>
                    <th className="py-3 pr-5 text-right font-semibold">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {jobs.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="py-10 text-center text-[13px] text-slate-500"
                      >
                        Print queue is empty. Submit a print job from Quick
                        Print to track it here.
                      </td>
                    </tr>
                  ) : (
                    jobs.map((job, idx) => (
                    <tr
                      key={`${job.id}-${idx}`}
                      className="transition-colors hover:bg-slate-50/70"
                    >
                      <td className="py-3.5 pr-4 pl-5 font-mono text-[12.5px] font-semibold text-slate-700">
                        {job.id}
                      </td>

                      <td className="py-3.5 pr-4">
                        <div className="text-[13.5px] font-semibold text-slate-900">
                          {job.productName}
                        </div>
                        <div className="mt-0.5 font-mono text-[11px] text-slate-500">
                          {job.batchAndSize}
                        </div>
                      </td>

                      <td className="py-3.5 pr-4 text-[12.5px] text-slate-700">
                        {job.printerAndAgent}
                      </td>

                      <td className="py-3.5 pr-4 font-mono text-[12.5px] font-semibold text-slate-900">
                        {job.copies}
                      </td>

                      <td className="py-3.5 pr-4 text-[12.5px]">
                        <span
                          className={cn(
                            "font-medium",
                            job.priority === "High"
                              ? "font-semibold text-slate-900"
                              : "text-slate-600"
                          )}
                        >
                          {job.priority}
                        </span>
                      </td>

                      <td className="py-3.5 pr-4">
                        <span
                          className={cn(
                            "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                            job.state === "Processing" &&
                              "bg-blue-50 text-blue-700 ring-1 ring-blue-200/80",
                            job.state === "Submitted" &&
                              "bg-amber-50 text-amber-700 ring-1 ring-amber-200/80",
                            job.state === "Printed" &&
                              "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80",
                            job.state === "Failed" &&
                              "bg-rose-50 text-rose-700 ring-1 ring-rose-200/80",
                            job.state === "Cancelled" &&
                              "bg-slate-100 text-slate-500 ring-1 ring-slate-200"
                          )}
                        >
                          {job.state}
                        </span>
                      </td>

                      <td className="py-3.5 pr-5 text-right">
                        {job.state === "Processing" ? (
                          <button
                            type="button"
                            onClick={() => handleCancel(job)}
                            className="text-[12.5px] font-semibold text-rose-600 hover:text-rose-800 hover:underline"
                          >
                            Cancel
                          </button>
                        ) : job.state === "Failed" ? (
                          <button
                            type="button"
                            onClick={() => handleRetry(job)}
                            className="text-[12.5px] font-semibold text-blue-600 hover:text-blue-800 hover:underline"
                          >
                            Retry
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleReprint(job)}
                            className="text-[12.5px] font-semibold text-blue-600 hover:text-blue-800 hover:underline"
                          >
                            Reprint
                          </button>
                        )}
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
    </div>
  );
}
