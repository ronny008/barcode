"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Camera,
  Keyboard,
  Repeat,
  ScanBarcode,
  Usb,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type {
  BarcodeDetectionResult,
  DetectorBarcodeFormat,
} from "@/lib/barcode/barcode.types";
import {
  playScannerBeep,
  useBarcodeScanner,
} from "@/hooks/use-barcode-scanner";
import { ScannerOverlay } from "./scanner-overlay";

type ScannerMode = "usb" | "camera";

export interface BarcodeScannerProps {
  open: boolean;
  onClose: () => void;
  onDetected: (code: string, meta?: BarcodeDetectionResult) => void;
  formats?: DetectorBarcodeFormat[];
  defaultMode?: ScannerMode;
}

export function BarcodeScanner({
  open,
  onClose,
  onDetected,
  formats,
  defaultMode = "usb",
}: BarcodeScannerProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [mode, setMode] = useState<ScannerMode>(defaultMode);
  const [continuous, setContinuous] = useState(false);
  const [enableBeep, setEnableBeep] = useState(true);
  const [manualCode, setManualCode] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (open && mode === "usb") {
      const id = window.setTimeout(() => {
        inputRef.current?.focus();
      }, 20);
      return () => window.clearTimeout(id);
    }
  }, [open, mode]);

  const handleCameraDetect = useCallback(
    (result: BarcodeDetectionResult) => {
      setFeedback(
        `Detected ${result.rawValue} (${result.format}) in ${result.decodeTimeMs.toFixed(1)} ms`
      );
      onDetected(result.rawValue, result);
    },
    [onDetected]
  );

  const handleDuplicate = useCallback((code: string) => {
    setFeedback(`Duplicate scan ignored: ${code}`);
  }, []);

  const {
    videoRef,
    status,
    error,
    metrics,
    torchSupported,
    torchOn,
    toggleTorch,
    zoomRange,
    zoomValue,
    setCameraZoom,
  } = useBarcodeScanner({
    active: open && mode === "camera",
    continuous,
    formats,
    enableBeep,
    onDetect: handleCameraDetect,
    onDuplicate: handleDuplicate,
  });

  if (!open) return null;

  const submitManualCode = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    if (enableBeep) playScannerBeep();
    onDetected(trimmed);
    setManualCode("");
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitManualCode(manualCode);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4">
      <div className="w-full max-w-md overflow-hidden rounded-[12px] border border-slate-200 bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <ScanBarcode className="size-4 text-[#0F294A]" />
            <h2 className="text-[15px] font-bold text-slate-900">
              Barcode Scanner
            </h2>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setEnableBeep((v) => !v)}
              title={enableBeep ? "Mute beep" : "Enable beep"}
              aria-label={enableBeep ? "Mute beep" : "Enable beep"}
              className="rounded-[6px] p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
            >
              {enableBeep ? (
                <Volume2 className="size-4" />
              ) : (
                <VolumeX className="size-4" />
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-[6px] p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              aria-label="Close scanner"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>

        {/* Mode Switcher */}
        <div className="border-b border-slate-100 px-4 py-2.5">
          <div className="grid grid-cols-2 gap-1.5 rounded-[9px] bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setMode("usb")}
              className={cn(
                "flex h-8 items-center justify-center gap-1.5 rounded-[7px] text-[12.5px] font-semibold transition-colors",
                mode === "usb"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              )}
            >
              <Usb className="size-3.5" />
              <span>USB / Manual</span>
            </button>
            <button
              type="button"
              onClick={() => setMode("camera")}
              className={cn(
                "flex h-8 items-center justify-center gap-1.5 rounded-[7px] text-[12.5px] font-semibold transition-colors",
                mode === "camera"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              )}
            >
              <Camera className="size-3.5" />
              <span>Camera</span>
            </button>
          </div>
        </div>

        <div className="p-4">
          {mode === "usb" ? (
            <div className="rounded-[10px] border border-slate-200 bg-slate-50/70 p-4">
              <div className="flex items-center gap-2 text-[12.5px] font-semibold text-slate-800">
                <Keyboard className="size-4 text-blue-600" />
                <span>Ready for USB / Bluetooth Scanner or Manual Entry</span>
              </div>
              <p className="mt-1 text-[11.5px] text-slate-500">
                Scan with a physical HID barcode gun or type an EAN-13, CODE128,
                or SKU below.
              </p>

              <form onSubmit={handleManualSubmit} className="mt-3.5 flex gap-2">
                <input
                  ref={inputRef}
                  type="text"
                  autoFocus
                  value={manualCode}
                  onChange={(e) => {
                    const val = e.target.value;
                    setManualCode(val);
                    if (/^\d{13}$/.test(val.trim())) {
                      submitManualCode(val);
                    }
                  }}
                  placeholder="Scan or type barcode / SKU..."
                  className="h-10 flex-1 rounded-[8px] border border-blue-300 bg-white px-3 font-mono text-[13px] text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 focus:outline-none"
                />
                <button
                  type="submit"
                  className="h-10 rounded-[8px] bg-[#0F294A] px-4 text-[12.5px] font-semibold text-white hover:bg-[#163863]"
                >
                  Lookup
                </button>
              </form>
            </div>
          ) : (
            <>
              <div className="relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-[10px] bg-slate-950">
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  className="h-full w-full object-cover"
                />
                <ScannerOverlay
                  status={status}
                  error={error}
                  torchSupported={torchSupported}
                  torchOn={torchOn}
                  onToggleTorch={toggleTorch}
                  zoomRange={zoomRange}
                  zoomValue={zoomValue}
                  onZoomChange={setCameraZoom}
                />
              </div>

              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-slate-500">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setContinuous((v) => !v)}
                    className={cn(
                      "inline-flex h-7 items-center gap-1 rounded-[6px] border px-2 text-[11px] font-semibold transition-colors",
                      continuous
                        ? "border-blue-400 bg-blue-50 text-blue-700"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    )}
                  >
                    <Repeat className="size-3" />
                    <span>{continuous ? "Continuous" : "Single Scan"}</span>
                  </button>
                  {metrics.engine && (
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-mono text-[10.5px] font-semibold text-emerald-700">
                      {metrics.engine === "native" ? "Native API" : "ZXing WASM"}
                    </span>
                  )}
                </div>

                <div className="font-mono text-[10.5px] text-slate-500">
                  {metrics.cameraInitMs !== null && (
                    <span>init {metrics.cameraInitMs}ms</span>
                  )}
                  {metrics.avgDecodeMs !== null && (
                    <span> • decode {metrics.avgDecodeMs}ms</span>
                  )}
                </div>
              </div>

              {feedback && (
                <div className="mt-2 rounded-[6px] bg-slate-50 px-2.5 py-1.5 font-mono text-[11px] text-slate-700">
                  {feedback}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
