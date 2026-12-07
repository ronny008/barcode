"use client";

import React, { useEffect, useMemo, useRef } from "react";
import type { SupportedBarcodeFormat } from "@/lib/barcode/barcode.types";
import { validateBarcodeValue } from "@/lib/barcode/barcode-validation";
import { renderBarcodeToSvg } from "@/lib/barcode/barcode-generator.service";

export interface BarcodeGeneratorProps {
  value: string;
  format?: SupportedBarcodeFormat;
  width?: number;
  height?: number;
  margin?: number;
  fontSize?: number;
  displayValue?: boolean;
  lineColor?: string;
  background?: string;
  fluid?: boolean;
  className?: string;
}

export const BarcodeGenerator = React.memo(function BarcodeGenerator({
  value,
  format = "CODE128",
  width = 1.6,
  height = 36,
  margin = 10,
  fontSize = 10,
  displayValue = true,
  lineColor = "#111827",
  background = "transparent",
  fluid = false,
  className,
}: BarcodeGeneratorProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);

  const validation = useMemo(
    () => validateBarcodeValue(value, format),
    [value, format]
  );

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || !validation.valid) return;

    renderBarcodeToSvg(svg, validation.normalized, {
      format,
      width,
      height,
      margin,
      fontSize,
      displayValue,
      lineColor,
      background,
    });
  }, [
    validation.valid,
    validation.normalized,
    format,
    width,
    height,
    margin,
    fontSize,
    displayValue,
    lineColor,
    background,
  ]);

  if (!validation.valid) {
    return (
      <div
        className="inline-flex flex-col items-center rounded border border-rose-200 bg-rose-50 px-2 py-1 text-center text-[10px] text-rose-700"
        title={validation.error}
      >
        <span className="font-semibold">Invalid {format}</span>
        <span className="font-mono text-[9px]">{value || "empty"}</span>
      </div>
    );
  }

  return (
    <div
      className={
        fluid
          ? `flex w-full flex-col items-center select-none ${className ?? ""}`
          : `inline-flex flex-col items-center select-none ${className ?? ""}`
      }
    >
      <svg
        ref={svgRef}
        className={fluid ? "h-auto w-full" : "h-auto max-w-full"}
        shapeRendering="crispEdges"
        aria-label={`${format} barcode ${validation.normalized}`}
      />
    </div>
  );
});
