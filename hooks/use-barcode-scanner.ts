"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type {
  BarcodeDetectionResult,
  DetectorBarcodeFormat,
  ScannerError,
  ScannerMetrics,
  ScannerStatus,
} from "@/lib/barcode/barcode.types";
import {
  DEFAULT_DETECTOR_FORMATS,
  detectBarcodesInSource,
  getBarcodeDetectorEngine,
} from "@/lib/barcode/barcode-detector.service";

export interface UseBarcodeScannerOptions {
  active: boolean;
  continuous?: boolean;
  formats?: DetectorBarcodeFormat[];
  targetFps?: number;
  duplicateCooldownMs?: number;
  enableBeep?: boolean;
  enableVibrate?: boolean;
  /** Fraction of the center video frame to scan (default 0.72 x 0.42). */
  scanRegion?: { widthRatio: number; heightRatio: number };
  onDetect: (result: BarcodeDetectionResult) => void;
  onDuplicate?: (code: string) => void;
}

interface ExtendedTrackCapabilities extends MediaTrackCapabilities {
  torch?: boolean;
  zoom?: { min: number; max: number; step: number };
  focusMode?: string[];
}

export function playScannerBeep(): void {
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
    // ignore audio restrictions
  }
}

function classifyScannerError(err: unknown): ScannerError {
  if (typeof window !== "undefined" && !window.isSecureContext) {
    return {
      code: "INSECURE_CONTEXT",
      message: "Camera access requires HTTPS or localhost.",
    };
  }
  const name = err instanceof Error ? err.name : "";
  const msg = err instanceof Error ? err.message : "";
  if (name === "NotAllowedError" || name === "PermissionDeniedError") {
    return {
      code: "PERMISSION_DENIED",
      message:
        "Camera permission denied. Allow camera access in browser settings or use USB / Manual mode.",
    };
  }
  if (
    name === "NotFoundError" ||
    name === "DevicesNotFoundError" ||
    name === "OverconstrainedError"
  ) {
    return {
      code: "CAMERA_UNAVAILABLE",
      message:
        "No compatible camera found. Connect a camera or use USB / Manual mode.",
    };
  }
  if (msg.toLowerCase().includes("wasm")) {
    return {
      code: "WASM_INIT_FAILED",
      message:
        "Barcode WebAssembly engine failed to initialize. Check network or reload.",
    };
  }
  return {
    code: "UNKNOWN",
    message: msg || "Unable to start camera scanner.",
  };
}

export function useBarcodeScanner({
  active,
  continuous = false,
  formats = DEFAULT_DETECTOR_FORMATS,
  targetFps = 18,
  duplicateCooldownMs = 1500,
  enableBeep = true,
  enableVibrate = true,
  scanRegion = { widthRatio: 0.72, heightRatio: 0.42 },
  onDetect,
  onDuplicate,
}: UseBarcodeScannerOptions) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const trackRef = useRef<MediaStreamTrack | null>(null);
  const roiCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const roiCtxRef = useRef<CanvasRenderingContext2D | null>(null);

  const isDetectingRef = useRef(false);
  const lastFrameTimeRef = useRef(0);
  const loopHandleRef = useRef<{ type: "rvfc" | "raf"; id: number } | null>(
    null
  );
  const lastScanRef = useRef<{ code: string; time: number } | null>(null);
  const sessionStartRef = useRef(0);
  const decodeSumRef = useRef(0);
  const decodeCountRef = useRef(0);
  const firstDetectedRef = useRef(false);

  const onDetectRef = useRef(onDetect);
  const onDuplicateRef = useRef(onDuplicate);
  useEffect(() => {
    onDetectRef.current = onDetect;
    onDuplicateRef.current = onDuplicate;
  }, [onDetect, onDuplicate]);

  const [status, setStatus] = useState<ScannerStatus>("idle");
  const [error, setError] = useState<ScannerError | null>(null);
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [zoomRange, setZoomRange] = useState<{
    min: number;
    max: number;
    step: number;
  } | null>(null);
  const [zoomValue, setZoomValue] = useState(1);
  const [metrics, setMetrics] = useState<ScannerMetrics>({
    engine: null,
    cameraInitMs: null,
    firstDetectionMs: null,
    lastDecodeMs: null,
    avgDecodeMs: null,
    scanCount: 0,
  });

  const stopResources = useCallback(() => {
    const loop = loopHandleRef.current;
    const video = videoRef.current;
    if (loop) {
      if (loop.type === "rvfc" && video && typeof video.cancelVideoFrameCallback === "function") {
        video.cancelVideoFrameCallback(loop.id);
      } else if (loop.type === "raf") {
        window.cancelAnimationFrame(loop.id);
      }
      loopHandleRef.current = null;
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    trackRef.current = null;
    isDetectingRef.current = false;
    setTorchOn(false);
    setTorchSupported(false);
    setZoomRange(null);
  }, []);

  const toggleTorch = useCallback(async () => {
    const track = trackRef.current;
    if (!track || !torchSupported) return;
    const next = !torchOn;
    try {
      await track.applyConstraints({
        advanced: [{ torch: next } as MediaTrackConstraintSet],
      });
      setTorchOn(next);
    } catch {
      // ignore unsupported runtime torch error
    }
  }, [torchOn, torchSupported]);

  const setCameraZoom = useCallback(
    async (value: number) => {
      const track = trackRef.current;
      if (!track || !zoomRange) return;
      const clamped = Math.max(zoomRange.min, Math.min(zoomRange.max, value));
      try {
        await track.applyConstraints({
          advanced: [{ zoom: clamped } as MediaTrackConstraintSet],
        });
        setZoomValue(clamped);
      } catch {
        // ignore unsupported runtime zoom error
      }
    },
    [zoomRange]
  );

  useEffect(() => {
    if (!active) {
      return;
    }

    let cancelled = false;
    sessionStartRef.current = performance.now();
    decodeSumRef.current = 0;
    decodeCountRef.current = 0;
    firstDetectedRef.current = false;
    lastScanRef.current = null;

    const init = async () => {
      await Promise.resolve();
      if (cancelled) return;
      setStatus("initializing");
      setError(null);

      if (typeof window !== "undefined" && !window.isSecureContext) {
        setStatus("error");
        setError({
          code: "INSECURE_CONTEXT",
          message: "Camera access requires HTTPS or localhost.",
        });
        return;
      }

      if (!navigator.mediaDevices?.getUserMedia) {
        setStatus("error");
        setError({
          code: "UNSUPPORTED_BROWSER",
          message:
            "Camera API is not supported in this browser. Use USB / Manual mode.",
        });
        return;
      }

      try {
        const [engine, stream] = await Promise.all([
          getBarcodeDetectorEngine(formats),
          navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: { ideal: "environment" },
              width: { ideal: 1280 },
              height: { ideal: 720 },
              frameRate: { ideal: 30, min: 15 },
            },
            audio: false,
          }),
        ]);

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        const track = stream.getVideoTracks()[0] ?? null;
        trackRef.current = track;

        if (track) {
          track.onended = () => {
            if (!cancelled) {
              setStatus("error");
              setError({
                code: "CAMERA_DISCONNECTED",
                message: "Camera was disconnected. Reconnect or use USB / Manual.",
              });
              stopResources();
            }
          };

          const caps = (
            typeof track.getCapabilities === "function"
              ? track.getCapabilities()
              : {}
          ) as ExtendedTrackCapabilities;

          if (caps.focusMode?.includes("continuous")) {
            track
              .applyConstraints({
                advanced: [
                  { focusMode: "continuous" } as MediaTrackConstraintSet,
                ],
              })
              .catch(() => {});
          }
          if (caps.torch) {
            setTorchSupported(true);
          }
          if (caps.zoom) {
            setZoomRange({
              min: caps.zoom.min,
              max: caps.zoom.max,
              step: caps.zoom.step || 0.1,
            });
            setZoomValue(caps.zoom.min);
          }
        }

        const video = videoRef.current;
        if (!video) return;

        video.srcObject = stream;
        await video.play();

        if (cancelled) {
          stopResources();
          return;
        }

        const initMs = Math.round(performance.now() - sessionStartRef.current);
        setMetrics({
          engine: engine.kind,
          cameraInitMs: initMs,
          firstDetectionMs: null,
          lastDecodeMs: null,
          avgDecodeMs: null,
          scanCount: 0,
        });
        setStatus("scanning");

        if (!roiCanvasRef.current) {
          roiCanvasRef.current = document.createElement("canvas");
          roiCtxRef.current = roiCanvasRef.current.getContext("2d", {
            willReadFrequently: true,
          });
        }

        const minFrameIntervalMs = 1000 / Math.max(10, Math.min(30, targetFps));

        const scheduleNext = (cb: () => void) => {
          if (cancelled) return;
          if (typeof video.requestVideoFrameCallback === "function") {
            const id = video.requestVideoFrameCallback(() => cb());
            loopHandleRef.current = { type: "rvfc", id };
          } else {
            const id = window.requestAnimationFrame(() => cb());
            loopHandleRef.current = { type: "raf", id };
          }
        };

        const tick = async () => {
          if (cancelled) return;

          const now = performance.now();
          if (
            !isDetectingRef.current &&
            now - lastFrameTimeRef.current >= minFrameIntervalMs &&
            video.readyState >= 2 &&
            video.videoWidth > 0
          ) {
            lastFrameTimeRef.current = now;
            isDetectingRef.current = true;

            try {
              const roiCanvas = roiCanvasRef.current;
              const roiCtx = roiCtxRef.current;
              if (roiCanvas && roiCtx) {
                const vw = video.videoWidth;
                const vh = video.videoHeight;
                const cropW = Math.max(
                  160,
                  Math.floor(vw * scanRegion.widthRatio)
                );
                const cropH = Math.max(
                  100,
                  Math.floor(vh * scanRegion.heightRatio)
                );
                const cropX = Math.floor((vw - cropW) / 2);
                const cropY = Math.floor((vh - cropH) / 2);

                if (roiCanvas.width !== cropW || roiCanvas.height !== cropH) {
                  roiCanvas.width = cropW;
                  roiCanvas.height = cropH;
                }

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

                const detected = await detectBarcodesInSource(
                  roiCanvas,
                  formats
                );
                const first = detected[0];

                if (first && !cancelled) {
                  const hitTime = performance.now();
                  const prev = lastScanRef.current;
                  if (
                    prev &&
                    prev.code === first.rawValue &&
                    hitTime - prev.time < duplicateCooldownMs
                  ) {
                    onDuplicateRef.current?.(first.rawValue);
                  } else {
                    lastScanRef.current = {
                      code: first.rawValue,
                      time: hitTime,
                    };

                    decodeSumRef.current += first.decodeTimeMs;
                    decodeCountRef.current += 1;
                    const firstMs = firstDetectedRef.current
                      ? null
                      : Math.round(hitTime - sessionStartRef.current);
                    firstDetectedRef.current = true;

                    setMetrics((m) => ({
                      ...m,
                      engine: first.engine,
                      firstDetectionMs: m.firstDetectionMs ?? firstMs,
                      lastDecodeMs: Number(first.decodeTimeMs.toFixed(1)),
                      avgDecodeMs: Number(
                        (decodeSumRef.current / decodeCountRef.current).toFixed(
                          1
                        )
                      ),
                      scanCount: decodeCountRef.current,
                    }));

                    if (enableBeep) playScannerBeep();
                    if (
                      enableVibrate &&
                      typeof navigator.vibrate === "function"
                    ) {
                      navigator.vibrate(50);
                    }

                    onDetectRef.current(first);

                    if (!continuous) {
                      stopResources();
                      setStatus("paused");
                      return;
                    }
                  }
                }
              }
            } catch {
              // ignore transient per-frame errors
            } finally {
              isDetectingRef.current = false;
            }
          }

          scheduleNext(() => {
            void tick();
          });
        };

        scheduleNext(() => {
          void tick();
        });
      } catch (err) {
        if (!cancelled) {
          setStatus("error");
          setError(classifyScannerError(err));
          stopResources();
        }
      }
    };

    void init();

    return () => {
      cancelled = true;
      stopResources();
    };
  }, [
    active,
    continuous,
    duplicateCooldownMs,
    enableBeep,
    enableVibrate,
    formats,
    scanRegion.heightRatio,
    scanRegion.widthRatio,
    stopResources,
    targetFps,
  ]);

  return {
    videoRef,
    status: active ? status : ("idle" as ScannerStatus),
    error: active ? error : null,
    metrics,
    torchSupported,
    torchOn,
    toggleTorch,
    zoomRange,
    zoomValue,
    setCameraZoom,
  };
}
