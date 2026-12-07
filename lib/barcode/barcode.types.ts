export type SupportedBarcodeFormat =
  | "CODE128"
  | "EAN13"
  | "EAN8"
  | "UPCA"
  | "CODE39";

export type DetectorBarcodeFormat =
  | "code_128"
  | "ean_13"
  | "ean_8"
  | "upc_a"
  | "code_39"
  | "qr_code";

export type DetectionEngineKind = "native" | "wasm";

export interface BarcodeValidationResult {
  valid: boolean;
  normalized: string;
  format: SupportedBarcodeFormat;
  error?: string;
}

export interface BarcodeGenerationOptions {
  format?: SupportedBarcodeFormat;
  width?: number;
  height?: number;
  margin?: number;
  fontSize?: number;
  displayValue?: boolean;
  lineColor?: string;
  background?: string;
}

export interface BarcodeDetectionResult {
  rawValue: string;
  format: string;
  engine: DetectionEngineKind;
  decodeTimeMs: number;
}

export type ScannerStatus =
  | "idle"
  | "initializing"
  | "scanning"
  | "paused"
  | "error";

export type ScannerErrorCode =
  | "PERMISSION_DENIED"
  | "CAMERA_UNAVAILABLE"
  | "UNSUPPORTED_BROWSER"
  | "WASM_INIT_FAILED"
  | "INSECURE_CONTEXT"
  | "CAMERA_DISCONNECTED"
  | "UNKNOWN";

export interface ScannerError {
  code: ScannerErrorCode;
  message: string;
}

export interface ScannerMetrics {
  engine: DetectionEngineKind | null;
  cameraInitMs: number | null;
  firstDetectionMs: number | null;
  lastDecodeMs: number | null;
  avgDecodeMs: number | null;
  scanCount: number;
}
