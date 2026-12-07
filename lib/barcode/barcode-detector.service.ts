import type {
  BarcodeDetectionResult,
  DetectionEngineKind,
  DetectorBarcodeFormat,
} from "./barcode.types";

export const DEFAULT_DETECTOR_FORMATS: DetectorBarcodeFormat[] = [
  "ean_13",
  "ean_8",
  "code_128",
  "upc_a",
  "code_39",
];

interface RawDetectedBarcode {
  rawValue?: string;
  format?: string;
}

interface BarcodeDetectorInstance {
  detect: (source: ImageBitmapSource) => Promise<RawDetectedBarcode[]>;
}

interface NativeBarcodeDetectorConstructor {
  new (options?: { formats?: string[] }): BarcodeDetectorInstance;
  getSupportedFormats?: () => Promise<readonly string[]>;
}

interface CachedEngine {
  detector: BarcodeDetectorInstance;
  kind: DetectionEngineKind;
  formats: DetectorBarcodeFormat[];
}

let cachedEngine: CachedEngine | null = null;
let initPromise: Promise<CachedEngine> | null = null;

async function createNativeDetectorIfSupported(
  formats: DetectorBarcodeFormat[]
): Promise<CachedEngine | null> {
  if (typeof window === "undefined") return null;
  const NativeDetector = (
    window as unknown as {
      BarcodeDetector?: NativeBarcodeDetectorConstructor;
    }
  ).BarcodeDetector;

  if (!NativeDetector) return null;

  try {
    if (typeof NativeDetector.getSupportedFormats === "function") {
      const supported = await NativeDetector.getSupportedFormats();
      const supportedSet = new Set(supported);
      const allSupported = formats.every((fmt) => supportedSet.has(fmt));
      if (!allSupported) {
        return null;
      }
    }

    const detector = new NativeDetector({ formats });
    return { detector, kind: "native", formats };
  } catch {
    return null;
  }
}

async function createWasmDetector(
  formats: DetectorBarcodeFormat[]
): Promise<CachedEngine> {
  const { BarcodeDetector: WasmBarcodeDetector, prepareZXingModule } =
    await import("barcode-detector/ponyfill");

  prepareZXingModule({
    overrides: {
      locateFile: (path: string, prefix: string) => {
        if (path.endsWith(".wasm")) {
          return "/wasm/zxing_reader.wasm";
        }
        return `${prefix}${path}`;
      },
    },
  });

  const detector = new WasmBarcodeDetector({ formats });
  return {
    detector: detector as unknown as BarcodeDetectorInstance,
    kind: "wasm",
    formats,
  };
}

/**
 * Initializes (or returns the cached) hybrid barcode detector singleton.
 * Safe to call repeatedly for preloading before the camera opens.
 */
export async function getBarcodeDetectorEngine(
  formats: DetectorBarcodeFormat[] = DEFAULT_DETECTOR_FORMATS
): Promise<CachedEngine> {
  if (cachedEngine) {
    return cachedEngine;
  }
  if (initPromise) {
    return initPromise;
  }

  initPromise = (async () => {
    const nativeEngine = await createNativeDetectorIfSupported(formats);
    if (nativeEngine) {
      cachedEngine = nativeEngine;
      return nativeEngine;
    }

    const wasmEngine = await createWasmDetector(formats);
    cachedEngine = wasmEngine;
    return wasmEngine;
  })();

  try {
    return await initPromise;
  } catch (err) {
    initPromise = null;
    throw err;
  }
}

/**
 * Preloads the detection engine and self-hosted WASM binary in the background.
 */
export function preloadBarcodeDetector(
  formats: DetectorBarcodeFormat[] = DEFAULT_DETECTOR_FORMATS
): void {
  if (typeof window === "undefined" || cachedEngine || initPromise) return;
  void getBarcodeDetectorEngine(formats).catch(() => {
    // Errors are surfaced cleanly if the user opens the scanner.
  });
}

export async function detectBarcodesInSource(
  source: ImageBitmapSource,
  formats: DetectorBarcodeFormat[] = DEFAULT_DETECTOR_FORMATS
): Promise<BarcodeDetectionResult[]> {
  const engine = await getBarcodeDetectorEngine(formats);
  const start = performance.now();
  const rawResults = await engine.detector.detect(source);
  const decodeTimeMs = Math.max(0.1, performance.now() - start);

  if (!rawResults || rawResults.length === 0) {
    return [];
  }

  const results: BarcodeDetectionResult[] = [];
  for (const item of rawResults) {
    const rawValue = item.rawValue?.trim();
    if (rawValue) {
      results.push({
        rawValue,
        format: item.format ?? "unknown",
        engine: engine.kind,
        decodeTimeMs,
      });
    }
  }
  return results;
}
