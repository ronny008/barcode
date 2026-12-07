import JsBarcode from "jsbarcode";
import type {
  BarcodeGenerationOptions,
  SupportedBarcodeFormat,
} from "./barcode.types";
import { validateBarcodeValue } from "./barcode-validation";

const JSBARCODE_FORMAT_MAP: Record<SupportedBarcodeFormat, string> = {
  CODE128: "CODE128",
  EAN13: "EAN13",
  EAN8: "EAN8",
  UPCA: "UPC",
  CODE39: "CODE39",
};

export interface RenderBarcodeSvgResult {
  valid: boolean;
  error?: string;
  normalizedValue: string;
}

/**
 * Renders a validated barcode directly onto an SVGElement using JsBarcode
 * with thermal-safe quiet zones and crisp module edges.
 */
export function renderBarcodeToSvg(
  svgElement: SVGSVGElement,
  rawValue: string,
  options: BarcodeGenerationOptions = {}
): RenderBarcodeSvgResult {
  const format: SupportedBarcodeFormat = options.format ?? "CODE128";
  const validation = validateBarcodeValue(rawValue, format);

  if (!validation.valid) {
    return {
      valid: false,
      error: validation.error,
      normalizedValue: validation.normalized,
    };
  }

  try {
    JsBarcode(svgElement, validation.normalized, {
      format: JSBARCODE_FORMAT_MAP[format],
      width: options.width ?? 1.8,
      height: options.height ?? 42,
      margin: options.margin ?? 10,
      fontSize: options.fontSize ?? 11,
      displayValue: options.displayValue ?? true,
      lineColor: options.lineColor ?? "#111827",
      background: options.background ?? "transparent",
      font: "monospace",
      textMargin: 2,
      flat: false,
    });

    svgElement.setAttribute("shape-rendering", "crispEdges");

    return {
      valid: true,
      normalizedValue: validation.normalized,
    };
  } catch (err) {
    return {
      valid: false,
      error:
        err instanceof Error ? err.message : "Failed to generate barcode.",
      normalizedValue: validation.normalized,
    };
  }
}
