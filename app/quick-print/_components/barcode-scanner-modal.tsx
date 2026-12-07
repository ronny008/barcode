"use client";

import React, { useEffect, useRef, useState } from "react";
import { BrowserMultiFormatReader } from "@zxing/browser";
import { BarcodeFormat, DecodeHintType } from "@zxing/library";
import { Camera, CameraOff, Keyboard, ScanBarcode, Usb, X } from "lucide-react";
import { cn } from "@/lib/utils";

type ScannerMode = "usb" | "camera";

interface BarcodeScannerModalProps {
  open: boolean;
  onClose: () => void;
  onDetected: (code: string) => void;
}

interface BarcodeDetectorLike {
  detect: (source: ImageBitmapSource) => Promise<{ rawValue?: string }[]>;
}

interface WindowWithBarcodeDetector extends Window {
  BarcodeDetector?: new (options?: {
    formats?: string[];
  }) => BarcodeDetectorLike;
}

function playBeep() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(1900, ctx.currentTime);
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.075);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.08);
    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 120);
  } catch {
    // ignore audio context errors
  }
}

export function BarcodeScannerModal({
  open,
  onClose,
  onDetected,
}: BarcodeScannerModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const detectedOnceRef = useRef(false);
  const [mode, setMode] = useState<ScannerMode>("usb");
  const [manualCode, setManualCode] = useState("");
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState(false);

  useEffect(() => {
    if (open && mode === "usb") {
      const id = window.setTimeout(() => {
        inputRef.current?.focus();
      }, 20);
      return () => window.clearTimeout(id);
    }
  }, [open, mode]);

  useEffect(() => {
    if (!open || mode !== "camera") return;

    detectedOnceRef.current = false;
    let cancelled = false;
    let rafId: number | null = null;
    let stream: MediaStream | null = null;

    const startFastScanner = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError(
          "Camera API is unavailable in this browser. Switch to USB / Manual."
        );
        return;
      }

      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: "environment" },
            width: { ideal: 640 },
            height: { ideal: 480 },
            frameRate: { ideal: 60, min: 24 },
          },
          audio: false,
        });

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        await video.play();
        setCameraActive(true);
        setCameraError(null);

        // Offscreen ROI canvas matching the center reticle band for millisecond decoding
        const roiCanvas = document.createElement("canvas");
        const roiCtx = roiCanvas.getContext("2d", {
          willReadFrequently: true,
        });

        const win = window as WindowWithBarcodeDetector;
        const nativeDetector = win.BarcodeDetector
          ? new win.BarcodeDetector({
              formats: ["ean_13", "ean_8", "code_128", "upc_a", "qr_code"],
            })
          : null;

        const hints = new Map();
        hints.set(DecodeHintType.POSSIBLE_FORMATS, [
          BarcodeFormat.EAN_13,
          BarcodeFormat.EAN_8,
          BarcodeFormat.CODE_128,
          BarcodeFormat.UPC_A,
          BarcodeFormat.QR_CODE,
        ]);
        const zxingReader = new BrowserMultiFormatReader(hints);

        let busy = false;

        const scanFrame = async () => {
          if (cancelled || detectedOnceRef.current) return;

          if (!busy && video.readyState >= 2 && video.videoWidth > 0) {
            busy = true;
            try {
              const vw = video.videoWidth;
              const vh = video.videoHeight;

              // Crop center 70% width x 42% height around the red laser line
              const cropW = Math.floor(vw * 0.7);
              const cropH = Math.floor(vh * 0.42);
              const cropX = Math.floor((vw - cropW) / 2);
              const cropY = Math.floor((vh - cropH) / 2);

              if (roiCanvas.width !== cropW || roiCanvas.height !== cropH) {
                roiCanvas.width = cropW;
                roiCanvas.height = cropH;
              }

              if (roiCtx) {
                roiCtx.drawImage(
                  video,
                  cropX,
                  cropY,
                  cropW,
                  cropH,
                  0,
                  0,
                  cropW,
                  cropH
                );

                let code: string | undefined;

                if (nativeDetector) {
                  const res = await nativeDetector.detect(roiCanvas);
                  code = res[0]?.rawValue?.trim();
                } else {
                  try {
                    const res = zxingReader.decodeFromCanvas(roiCanvas);
                    code = res?.getText()?.trim();
                  } catch {
                    // No barcode in this frame — expected on empty frames
                  }
                }

                if (code && !cancelled && !detectedOnceRef.current) {
                  detectedOnceRef.current = true;
                  playBeep();
                  onDetected(code);
                  return;
                }
              }
            } catch {
              // ignore transient frame errors
            } finally {
              busy = false;
            }
          }

          if (!cancelled && !detectedOnceRef.current) {
            rafId = window.requestAnimationFrame(scanFrame);
          }
        };

        rafId = window.requestAnimationFrame(scanFrame);
      } catch {
        if (!cancelled) {
          setCameraError(
            "Camera permission denied or no camera found. Use USB / Manual mode."
          );
          setCameraActive(false);
        }
      }
    };

    startFastScanner();

    return () => {
      cancelled = true;
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
      setCameraActive(false);
    };
  }, [open, mode, onDetected]);

  if (!open) return null;

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = manualCode.trim();
    if (!trimmed) return;
    playBeep();
    onDetected(trimmed);
    setManualCode("");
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
          <button
            type="button"
            onClick={onClose}
            className="rounded-[6px] p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close scanner"
          >
            <X className="size-4" />
          </button>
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
                <span>Ready for USB Barcode Scanner or Manual Entry</span>
              </div>
              <p className="mt-1 text-[11.5px] text-slate-500">
                Point your USB barcode gun at a label and scan, or type an
                EAN-13 / SKU below and press Enter.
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
                      playBeep();
                      onDetected(val.trim());
                      setManualCode("");
                    }
                  }}
                  placeholder="Scan or type EAN-13 / SKU..."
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
              {/* Camera Viewfinder */}
              <div className="relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-[10px] bg-slate-950">
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  className="h-full w-full object-cover"
                />

                {cameraActive && !cameraError && (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <div className="relative h-28 w-56 rounded-[8px] border-2 border-emerald-400/90 shadow-[0_0_0_9999px_rgba(2,6,23,0.45)]">
                      <div className="absolute top-1/2 right-2 left-2 h-0.5 -translate-y-1/2 animate-pulse bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.9)]" />
                    </div>
                  </div>
                )}

                {cameraError && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-900/95 p-5 text-center">
                    <CameraOff className="size-7 text-slate-400" />
                    <p className="text-[12.5px] leading-relaxed text-slate-300">
                      {cameraError}
                    </p>
                  </div>
                )}
              </div>

              <div className="mt-2.5 flex items-center justify-between text-[11.5px] text-slate-500">
                <span className="flex items-center gap-1.5">
                  <Camera className="size-3.5 text-emerald-600" />
                  {cameraActive
                    ? "High-speed ROI scan active — align barcode in box"
                    : cameraError
                      ? "Camera unavailable"
                      : "Starting camera..."}
                </span>
                {cameraActive && (
                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10.5px] font-semibold text-emerald-700">
                    60fps Scan
                  </span>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
