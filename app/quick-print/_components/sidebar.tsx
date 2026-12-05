"use client";

import React, { useSyncExternalStore } from "react";
import Link from "next/link";
import {
  Printer,
  PenTool,
  Package,
  Layers,
  ListOrdered,
  Monitor,
  BarChart3,
  Settings,
  Tag,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { COMPANY_INFO } from "./data";
import { getQueueSnapshot, subscribeProducts } from "@/lib/product-store";
import { INITIAL_QUEUE_JOBS } from "@/app/print-queue/_components/queue-data";

export type NavSection =
  | "quick-print"
  | "label-studio"
  | "products"
  | "batches"
  | "print-queue"
  | "printers-agents"
  | "reports"
  | "settings";

interface SidebarProps {
  activeNav: NavSection;
  onSelectNav: (nav: NavSection) => void;
  queueCount: number;
}

const NAV_ITEMS: {
  id: NavSection;
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  hasBadge?: boolean;
}[] = [
  { id: "quick-print", label: "Quick Print", href: "/", icon: Printer },
  {
    id: "label-studio",
    label: "Label Studio",
    href: "/label-studio",
    icon: PenTool,
  },
  { id: "products", label: "Products", href: "/products", icon: Package },
  { id: "batches", label: "Batches", href: "/batches", icon: Layers },
  {
    id: "print-queue",
    label: "Print Queue",
    href: "/print-queue",
    icon: ListOrdered,
    hasBadge: true,
  },
  {
    id: "printers-agents",
    label: "Printers & Agents",
    href: "/printers-agents",
    icon: Monitor,
  },
  { id: "reports", label: "Reports", href: "/reports", icon: BarChart3 },
  { id: "settings", label: "Settings", href: "/settings", icon: Settings },
];

export const QuickPrintSidebar = React.memo(function QuickPrintSidebar({
  activeNav,
  onSelectNav,
  queueCount,
}: SidebarProps) {
  const queueJobs = useSyncExternalStore(
    subscribeProducts,
    () => getQueueSnapshot(INITIAL_QUEUE_JOBS),
    () => INITIAL_QUEUE_JOBS
  );

  const liveQueueCount = queueJobs.filter(
    (j) => j.state === "Processing" || j.state === "Submitted"
  ).length;
  const badgeCount = liveQueueCount || queueCount;

  return (
    <aside className="sticky top-0 flex h-screen w-[236px] shrink-0 flex-col border-r border-slate-200 bg-[#F8FAFC] select-none">
      {/* Brand Header */}
      <div className="flex items-center gap-2.5 border-b border-slate-200 px-4 py-3.5">
        <div className="flex size-8 items-center justify-center rounded-[8px] bg-[#0F294A] text-white shadow-xs">
          <Tag className="size-4" />
        </div>
        <div className="leading-tight">
          <div className="text-[14px] font-bold tracking-tight text-slate-900">
            LabelCraft Pro
          </div>
          <div className="text-[11px] font-medium text-slate-500">
            Food &amp; Bakery
          </div>
        </div>
      </div>

      {/* Company & FSSAI Info */}
      <div className="border-b border-slate-200 px-4 py-3">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-[12.5px] font-semibold text-slate-800">
            {COMPANY_INFO.name}
          </span>
          <span className="font-mono text-[11px] font-medium text-slate-500">
            {COMPANY_INFO.branchCode}
          </span>
        </div>
        <div className="mt-0.5 font-mono text-[11px] text-slate-500">
          FSSAI: {COMPANY_INFO.fssaiLicense}
        </div>
      </div>

      {/* Navigation */}
      <nav
        className="flex-1 space-y-1 overflow-y-auto px-2.5 py-3"
        aria-label="Main navigation"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeNav === item.id;
          return (
            <Link
              key={item.id}
              href={item.href}
              onClick={() => onSelectNav(item.id)}
              className={cn(
                "flex w-full items-center justify-between rounded-[8px] px-3 py-2 text-left text-[13px] font-medium transition-colors",
                isActive
                  ? "bg-[#E6F0FF] text-[#1D4ED8]"
                  : "text-slate-600 hover:bg-slate-200/60 hover:text-slate-900"
              )}
            >
              <span className="flex items-center gap-2.5">
                <Icon
                  className={cn(
                    "size-4",
                    isActive ? "text-[#1D4ED8]" : "text-slate-500"
                  )}
                />
                <span>{item.label}</span>
              </span>
              {item.hasBadge && badgeCount > 0 && (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-blue-100 px-1.5 text-[11px] font-semibold text-blue-700">
                  {badgeCount}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Desktop Agent Footer */}
      <Link
        href="/printers-agents"
        onClick={() => onSelectNav("printers-agents")}
        className="block w-full border-t border-slate-200 px-4 py-3.5 text-left transition-colors hover:bg-slate-100/80"
      >
        <div className="flex items-center justify-between">
          <span className="text-[11.5px] font-medium text-slate-500">
            Desktop Agent
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200/80">
            <span className="size-1.5 rounded-full bg-emerald-500" />
            Online
          </span>
        </div>
        <div className="mt-1.5 font-mono text-[11.5px] font-semibold text-slate-800">
          WIN-PACK-01 • v2.4.1
        </div>
        <div className="mt-0.5 text-[11px] text-slate-500">
          2 thermal printers connected
        </div>
      </Link>
    </aside>
  );
});
