"use client";

import React from "react";
import { Printer } from "lucide-react";
import { COMPANY_INFO, LabelTemplate, ProductBatch, ProductSku } from "./data";
import { Ean13Barcode } from "./ean13-barcode";

interface LiveLabelPreviewProps {
  product: ProductSku;
  batch: ProductBatch;
  template: LabelTemplate;
  mrpOverride: string;
  batchNoOverride: string;
  useByOverride: string;
  copies: number;
  onTestPrint: () => void;
  onPrintLabels: () => void;
  isPrinting?: boolean;
}

export const LiveLabelPreview = React.memo(function LiveLabelPreview({
  product,
  batch,
  template,
  mrpOverride,
  batchNoOverride,
  useByOverride,
  copies,
  onTestPrint,
  onPrintLabels,
  isPrinting = false,
}: LiveLabelPreviewProps) {
  const displayMrp = mrpOverride.trim() || product.mrp;
  const displayBatchNo = batchNoOverride.trim() || batch.batchNo;
  const displayUseBy = useByOverride.trim() || batch.useByDate;
  const safeCopies = Math.max(1, Number.isFinite(copies) ? copies : 1);

  return (
    <div className="rounded-[12px] border border-slate-200 bg-white p-5 shadow-xs">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-[15px] font-semibold text-slate-900">
            Live Label Preview
          </h2>
          <p className="mt-0.5 text-[12px] text-slate-500">
            {template.dimensions} • {template.mediaType}
          </p>
        </div>
        <span className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[10.5px] font-semibold tracking-wider text-blue-700 uppercase">
          1:1 SCALE
        </span>
      </div>

      {/* Preview Stage */}
      <div className="mt-4 rounded-[10px] border border-slate-200/80 bg-[#F1F5F9] p-4 sm:p-5">
        {/* Thermal Label */}
        <div className="label-paper mx-auto max-w-[330px] rounded-[8px] border border-slate-300/90 bg-white p-4 shadow-sm">
          {/* Top Row: Company + Title + Veg Mark */}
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
              className={`mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-[2px] border-[1.5px] ${
                product.isVeg ? "border-emerald-700" : "border-red-600"
              }`}
              title={product.isVeg ? "Vegetarian" : "Non-Vegetarian"}
            >
              <span
                className={`size-2 rounded-full ${
                  product.isVeg ? "bg-emerald-700" : "bg-red-600"
                }`}
              />
            </div>
          </div>

          {/* Net Wt & MRP */}
          <div className="mt-3 flex items-baseline justify-between gap-2 border-b border-slate-200 pb-2.5">
            <div className="text-[12px] text-slate-700">
              Net Wt:{" "}
              <span className="font-bold text-slate-950">{product.weight}</span>
            </div>
            <div className="text-right">
              <div className="text-[13.5px] font-bold text-slate-950">
                MRP ₹{displayMrp}
              </div>
              <div className="text-[9.5px] text-slate-500">
                (Incl. of all taxes)
              </div>
            </div>
          </div>

          {/* Batch Strip */}
          <div className="mt-2.5 grid grid-cols-3 gap-2 rounded-[6px] bg-slate-100/90 px-2.5 py-1.5">
            <div>
              <div className="text-[9.5px] font-medium text-slate-500">
                Batch No.
              </div>
              <div className="mt-0.5 truncate font-mono text-[10.5px] font-bold text-slate-900">
                {displayBatchNo}
              </div>
            </div>
            <div>
              <div className="text-[9.5px] font-medium text-slate-500">
                Mfg. Date
              </div>
              <div className="mt-0.5 truncate text-[10.5px] font-semibold text-slate-900">
                {batch.mfgDate}
              </div>
            </div>
            <div>
              <div className="text-[9.5px] font-medium text-slate-500">
                Use By
              </div>
              <div className="mt-0.5 truncate text-[10.5px] font-semibold text-slate-900">
                {displayUseBy}
              </div>
            </div>
          </div>

          {/* Ingredients & Allergen */}
          <div className="mt-2.5 text-[10px] leading-relaxed text-slate-700">
            <span className="font-bold text-slate-900">Ingredients:</span>{" "}
            {product.ingredients}{" "}
            <span className="font-bold text-slate-900">Allergen:</span>{" "}
            {product.allergen}
          </div>

          {/* Footer: FSSAI & Barcode */}
          <div className="mt-3 flex items-end justify-between gap-2 border-t border-slate-100 pt-2.5">
            <div>
              <div className="text-[9.5px] font-medium text-slate-500">
                FSSAI Lic. No.
              </div>
              <div className="mt-0.5 font-mono text-[10.5px] font-semibold text-slate-800">
                {COMPANY_INFO.fssaiLicense}
              </div>
            </div>
            <Ean13Barcode code={product.ean13} />
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="mt-4 flex items-center gap-2.5">
        <button
          type="button"
          onClick={onTestPrint}
          disabled={isPrinting}
          className="inline-flex h-10 items-center justify-center rounded-[8px] border border-slate-200 bg-white px-4 text-[13px] font-semibold text-slate-800 transition-colors hover:bg-slate-50 disabled:opacity-50"
        >
          Test Print (1)
        </button>
        <button
          type="button"
          onClick={onPrintLabels}
          disabled={isPrinting}
          className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-[8px] bg-[#0F294A] px-4 text-[13px] font-semibold text-white shadow-xs transition-colors hover:bg-[#163863] disabled:opacity-50"
        >
          <Printer className="size-4" />
          <span>
            {isPrinting
              ? "Sending to Printer..."
              : `Print ${safeCopies} ${safeCopies === 1 ? "Label" : "Labels"}`}
          </span>
        </button>
      </div>
    </div>
  );
});
