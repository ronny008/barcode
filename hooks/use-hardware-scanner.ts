"use client";

import { useEffect, useRef } from "react";

export interface UseHardwareScannerOptions {
  enabled?: boolean;
  minLength?: number;
  maxKeyIntervalMs?: number;
  duplicateCooldownMs?: number;
  onScan: (code: string) => void;
}

/**
 * Listens for rapid HID keystrokes from physical USB / Bluetooth barcode
 * scanners (ending in Enter or Tab) without interfering with normal typing.
 */
export function useHardwareScanner({
  enabled = true,
  minLength = 4,
  maxKeyIntervalMs = 80,
  duplicateCooldownMs = 1200,
  onScan,
}: UseHardwareScannerOptions): void {
  const onScanRef = useRef(onScan);
  const bufferRef = useRef("");
  const lastKeyTimeRef = useRef(0);
  const lastCodeRef = useRef<{ code: string; time: number } | null>(null);

  useEffect(() => {
    onScanRef.current = onScan;
  }, [onScan]);

  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        target?.isContentEditable
      ) {
        return;
      }

      const now = performance.now();
      if (now - lastKeyTimeRef.current > maxKeyIntervalMs) {
        bufferRef.current = "";
      }
      lastKeyTimeRef.current = now;

      if (e.key === "Enter" || e.key === "Tab") {
        const scanned = bufferRef.current.trim();
        bufferRef.current = "";
        if (scanned.length >= minLength) {
          e.preventDefault();
          const last = lastCodeRef.current;
          if (
            last &&
            last.code === scanned &&
            now - last.time < duplicateCooldownMs
          ) {
            return;
          }
          lastCodeRef.current = { code: scanned, time: now };
          onScanRef.current(scanned);
        }
        return;
      }

      if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        bufferRef.current += e.key;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      bufferRef.current = "";
    };
  }, [enabled, minLength, maxKeyIntervalMs, duplicateCooldownMs]);
}
