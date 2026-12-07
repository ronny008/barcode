"use client";

import React from "react";
import {
  BarcodeScanner,
  type BarcodeScannerProps,
} from "@/components/barcode/barcode-scanner";

export function BarcodeScannerModal(props: BarcodeScannerProps) {
  return <BarcodeScanner {...props} />;
}
