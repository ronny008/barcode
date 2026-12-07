"use client";

import React, { useMemo } from "react";
import { BarcodeGenerator } from "@/components/barcode/barcode-generator";
import type { SupportedBarcodeFormat } from "@/lib/barcode/barcode.types";
import { validateBarcodeValue } from "@/lib/barcode/barcode-validation";

interface Ean13BarcodeProps {
  code: string;
  fluid?: boolean;
  format?: SupportedBarcodeFormat;
}

export const Ean13Barcode = React.memo(function Ean13Barcode({
  code,
  fluid = false,
  format = "EAN13",
}: Ean13BarcodeProps) {
  const resolvedFormat = useMemo<SupportedBarcodeFormat>(() => {
    if (validateBarcodeValue(code, format).valid) {
      return format;
    }
    // Fall back to CODE128 for legacy/internal codes whose check digit is not valid EAN-13.
    if (format !== "CODE128" && validateBarcodeValue(code, "CODE128").valid) {
      return "CODE128";
    }
    return format;
  }, [code, format]);

  return (
    <BarcodeGenerator
      value={code}
      format={resolvedFormat}
      width={resolvedFormat === "CODE128" ? 1.3 : 1.35}
      height={resolvedFormat === "CODE128" ? 30 : 34}
      margin={6}
      fontSize={10}
      fluid={fluid}
    />
  );
});
