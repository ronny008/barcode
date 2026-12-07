"use client";

import React from "react";
import { CameraOff, Flashlight, FlashlightOff, ZoomIn } from "lucide-react";
import type { ScannerError, ScannerStatus } from "@/lib/barcode/barcode.types";

interface ScannerOverlayProps {
  status: ScannerStatus;
  error: ScannerError | null;
  torchSupported: boolean;
  torchOn: boolean;
  onToggleTorch: () => void;
  zoomRange: { min: number; max: number; step: number } | null;
  zoomValue: number;
  onZoomChange: (val: number) => void;
}

export const ScannerOverlay = React.memo(function ScannerOverlay({
  status,
  error,
  torchSupported,
  torchOn,
  onToggleTorch,
  zoomRange,
  zoomValue,
  onZoomChange,
}: ScannerOverlayProps) {
  return (
    <>
      {status === "scanning" && !error && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="relative h-[42%] w-[72%] rounded-[6px] border border-emerald-400/90 shadow-[0_0_0_9999px_rgba(2,6,23,0.45)]">
            <span className="absolute -top-0.5 -left-0.5 h-3 w-3 border-t-2 border-l-2 border-emerald-400" />
            <span className="absolute -top-0.5 -right-0.5 h-3 w-3 border-t-2 border-r-2 border-emerald-400" />
            <span className="absolute -bottom-0.5 -left-0.5 h-3 w-3 border-b-2 border-l-2 border-emerald-400" />
            <span className="absolute -right-0.5 -bottom-0.5 h-3 w-3 border-r-2 border-b-2 border-emerald-400" />
            <div className="absolute top-1/2 right-2 left-2 h-[1.5px] -translate-y-1/2 bg-rose-500/90" />
          </div>
        </div>
      )}

      {/* Hardware Controls (Flashlight & Zoom) */}
      {status === "scanning" && (torchSupported || zoomRange) && (
        <div className="absolute right-2.5 bottom-2.5 left-2.5 flex items-center justify-between gap-2">
          {torchSupported ? (
            <button
              type="button"
              onClick={onToggleTorch}
              className="inline-flex h-8 items-center gap-1.5 rounded-[7px] bg-slate-900/75 px-2.5 text-[11.5px] font-medium text-white hover:bg-slate-900"
              aria-label={torchOn ? "Turn off flashlight" : "Turn on flashlight"}
            >
              {torchOn ? (
                <FlashlightOff className="size-3.5 text-amber-400" />
              ) : (
                <Flashlight className="size-3.5" />
              )}
              <span>{torchOn ? "Flash On" : "Flash"}</span>
            </button>
          ) : (
            <span />
          )}

          {zoomRange && (
            <label className="inline-flex h-8 items-center gap-1.5 rounded-[7px] bg-slate-900/75 px-2.5 text-[11px] font-medium text-white">
              <ZoomIn className="size-3.5" />
              <input
                type="range"
                min={zoomRange.min}
                max={zoomRange.max}
                step={zoomRange.step}
                value={zoomValue}
                onChange={(e) => onZoomChange(parseFloat(e.target.value))}
                className="w-20 accent-emerald-400"
                aria-label="Camera zoom"
              />
              <span className="font-mono">{zoomValue.toFixed(1)}×</span>
            </label>
          )}
        </div>
      )}

      {status === "initializing" && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-950/75 text-[12.5px] font-medium text-slate-200">
          Initializing camera...
        </div>
      )}

      {status === "error" && error && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-900/95 p-5 text-center">
          <CameraOff className="size-7 text-slate-400" />
          <p className="text-[12.5px] leading-relaxed text-slate-200">
            {error.message}
          </p>
        </div>
      )}
    </>
  );
});
