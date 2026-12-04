import type { ProductSku } from "@/app/quick-print/_components/data";
import type { CatalogProduct } from "@/app/products/_components/products-data";
import type { QueueJob } from "@/app/print-queue/_components/queue-data";
import type { StudioLayer } from "@/app/label-studio/_components/studio-data";
import type { BatchRecord } from "@/app/batches/_components/batches-data";

const QUICK_PRINT_KEY = "labelcraft_quick_print_products_v1";
const CATALOG_KEY = "labelcraft_catalog_products_v2";
const QUEUE_KEY = "labelcraft_print_queue_v1";
const STUDIO_KEY = "labelcraft_studio_layers_v1";
const TEMPLATES_KEY = "labelcraft_saved_templates_v1";
const BATCHES_KEY = "labelcraft_batches_v1";
const STORE_EVENT = "labelcraft-products-updated";

export interface SavedTemplateRecord {
  id: string;
  name: string;
  version: string;
  dimensions: string;
  mediaType: string;
  layers: StudioLayer[];
  updatedAt: string;
}

let cachedTemplatesRaw: string | null = null;
let cachedTemplatesParsed: SavedTemplateRecord[] | null = null;

let cachedBatchesRaw: string | null = null;
let cachedBatchesParsed: BatchRecord[] | null = null;

let cachedQuickPrintRaw: string | null = null;
let cachedQuickPrintParsed: ProductSku[] | null = null;

let cachedCatalogRaw: string | null = null;
let cachedCatalogParsed: CatalogProduct[] | null = null;

let cachedQueueRaw: string | null = null;
let cachedQueueParsed: QueueJob[] | null = null;

let cachedStudioRaw: string | null = null;
let cachedStudioParsed: StudioLayer[] | null = null;

export function subscribeProducts(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  const handler = () => callback();
  window.addEventListener("storage", handler);
  window.addEventListener(STORE_EVENT, handler);
  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener(STORE_EVENT, handler);
  };
}

function notifySubscribers() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(STORE_EVENT));
  }
}

export function getQuickPrintSnapshot(fallback: ProductSku[]): ProductSku[] {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(QUICK_PRINT_KEY);
    if (!raw) return fallback;
    if (raw === cachedQuickPrintRaw && cachedQuickPrintParsed) {
      return cachedQuickPrintParsed;
    }
    const parsed = JSON.parse(raw) as ProductSku[];
    if (Array.isArray(parsed) && parsed.length > 0) {
      cachedQuickPrintRaw = raw;
      cachedQuickPrintParsed = parsed;
      return parsed;
    }
    return fallback;
  } catch {
    return fallback;
  }
}

export function saveQuickPrintProducts(products: ProductSku[]) {
  if (typeof window === "undefined") return;
  try {
    const raw = JSON.stringify(products);
    cachedQuickPrintRaw = raw;
    cachedQuickPrintParsed = products;
    window.localStorage.setItem(QUICK_PRINT_KEY, raw);
    notifySubscribers();
  } catch {
    // ignore storage quota errors
  }
}

export function getCatalogSnapshot(
  fallback: CatalogProduct[]
): CatalogProduct[] {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(CATALOG_KEY);
    if (!raw) return fallback;
    if (raw === cachedCatalogRaw && cachedCatalogParsed) {
      return cachedCatalogParsed;
    }
    const parsed = JSON.parse(raw) as CatalogProduct[];
    if (Array.isArray(parsed) && parsed.length > 0) {
      cachedCatalogRaw = raw;
      cachedCatalogParsed = parsed;
      return parsed;
    }
    return fallback;
  } catch {
    return fallback;
  }
}

export function saveCatalogProducts(products: CatalogProduct[]) {
  if (typeof window === "undefined") return;
  try {
    const raw = JSON.stringify(products);
    cachedCatalogRaw = raw;
    cachedCatalogParsed = products;
    window.localStorage.setItem(CATALOG_KEY, raw);
    notifySubscribers();
  } catch {
    // ignore storage quota errors
  }
}

export function upsertQuickPrintFromCatalog(
  item: CatalogProduct,
  fallback: ProductSku[]
) {
  const existing = getQuickPrintSnapshot(fallback);
  const idx = existing.findIndex(
    (p) => p.sku.toLowerCase() === item.sku.toLowerCase()
  );
  const mapped: ProductSku = {
    id: item.id,
    name: item.name,
    shortName: item.name,
    sku: item.sku,
    weight: item.weight,
    mrp: item.mrp,
    ean13: item.barcode,
    ingredients:
      idx >= 0
        ? existing[idx].ingredients
        : "Wheat Flour, Water, Butter, Sea Salt.",
    allergen: idx >= 0 ? existing[idx].allergen : "Contains Wheat (Gluten).",
    isVeg: item.isVeg,
    batches:
      idx >= 0
        ? existing[idx].batches
        : [
            {
              id: `b-${item.sku.toLowerCase()}`,
              batchNo: "B-261204-A",
              mfgDate: "04 Dec 2026",
              useByDate: "08 Dec 2026",
              unitsLeft: item.units,
              shelfLifeDays: 4,
            },
          ],
  };

  const next =
    idx >= 0
      ? existing.map((p, i) => (i === idx ? mapped : p))
      : [mapped, ...existing];
  saveQuickPrintProducts(next);
}

export function removeQuickPrintBySkus(
  skus: string[],
  fallback: ProductSku[]
) {
  const lower = new Set(skus.map((s) => s.toLowerCase()));
  const existing = getQuickPrintSnapshot(fallback);
  const next = existing.filter((p) => !lower.has(p.sku.toLowerCase()));
  saveQuickPrintProducts(next);
}

export function getQueueSnapshot(fallback: QueueJob[]): QueueJob[] {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(QUEUE_KEY);
    if (!raw) return fallback;
    if (raw === cachedQueueRaw && cachedQueueParsed) {
      return cachedQueueParsed;
    }
    const parsed = JSON.parse(raw) as QueueJob[];
    if (Array.isArray(parsed) && parsed.length > 0) {
      cachedQueueRaw = raw;
      cachedQueueParsed = parsed;
      return parsed;
    }
    return fallback;
  } catch {
    return fallback;
  }
}

export function saveQueueJobs(jobs: QueueJob[]) {
  if (typeof window === "undefined") return;
  try {
    const raw = JSON.stringify(jobs);
    cachedQueueRaw = raw;
    cachedQueueParsed = jobs;
    window.localStorage.setItem(QUEUE_KEY, raw);
    notifySubscribers();
  } catch {
    // ignore storage quota errors
  }
}

export function enqueueQueueJob(job: QueueJob, fallback: QueueJob[]) {
  const existing = getQueueSnapshot(fallback);
  saveQueueJobs([job, ...existing]);
}

export function getNextPrintJobId(
  fallbackQueue: QueueJob[],
  extraIds: string[] = []
): string {
  const existing = getQueueSnapshot(fallbackQueue);
  const allIds = [...existing.map((j) => j.id), ...extraIds];
  let maxNum = 8494;
  for (const id of allIds) {
    const match = /^#PJ-(\d+)$/.exec(id);
    if (match) {
      const n = parseInt(match[1], 10);
      if (n > maxNum) maxNum = n;
    }
  }
  return `#PJ-${maxNum + 1}`;
}

export function getStudioLayersSnapshot(
  fallback: StudioLayer[]
): StudioLayer[] {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(STUDIO_KEY);
    if (!raw) return fallback;
    if (raw === cachedStudioRaw && cachedStudioParsed) {
      return cachedStudioParsed;
    }
    const parsed = JSON.parse(raw) as StudioLayer[];
    if (Array.isArray(parsed) && parsed.length > 0) {
      cachedStudioRaw = raw;
      cachedStudioParsed = parsed;
      return parsed;
    }
    return fallback;
  } catch {
    return fallback;
  }
}

export function saveStudioLayers(layers: StudioLayer[]) {
  if (typeof window === "undefined") return;
  try {
    const raw = JSON.stringify(layers);
    cachedStudioRaw = raw;
    cachedStudioParsed = layers;
    window.localStorage.setItem(STUDIO_KEY, raw);
    notifySubscribers();
  } catch {
    // ignore storage quota errors
  }
}

export function getSavedTemplatesSnapshot(
  fallback: SavedTemplateRecord[]
): SavedTemplateRecord[] {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(TEMPLATES_KEY);
    if (!raw) return fallback;
    if (raw === cachedTemplatesRaw && cachedTemplatesParsed) {
      return cachedTemplatesParsed;
    }
    const parsed = JSON.parse(raw) as SavedTemplateRecord[];
    if (Array.isArray(parsed) && parsed.length > 0) {
      cachedTemplatesRaw = raw;
      cachedTemplatesParsed = parsed;
      return parsed;
    }
    return fallback;
  } catch {
    return fallback;
  }
}

export function saveTemplateRecord(
  record: SavedTemplateRecord,
  fallback: SavedTemplateRecord[]
) {
  if (typeof window === "undefined") return;
  try {
    const existing = getSavedTemplatesSnapshot(fallback);
    const idx = existing.findIndex((t) => t.id === record.id);
    const next =
      idx >= 0
        ? existing.map((t, i) => (i === idx ? record : t))
        : [record, ...existing];
    const raw = JSON.stringify(next);
    cachedTemplatesRaw = raw;
    cachedTemplatesParsed = next;
    window.localStorage.setItem(TEMPLATES_KEY, raw);
    notifySubscribers();
  } catch {
    // ignore storage quota errors
  }
}

export function getBatchesSnapshot(fallback: BatchRecord[]): BatchRecord[] {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(BATCHES_KEY);
    if (!raw) return fallback;
    if (raw === cachedBatchesRaw && cachedBatchesParsed) {
      return cachedBatchesParsed;
    }
    const parsed = JSON.parse(raw) as BatchRecord[];
    if (Array.isArray(parsed) && parsed.length > 0) {
      cachedBatchesRaw = raw;
      cachedBatchesParsed = parsed;
      return parsed;
    }
    return fallback;
  } catch {
    return fallback;
  }
}

export function saveBatches(batches: BatchRecord[]) {
  if (typeof window === "undefined") return;
  try {
    const raw = JSON.stringify(batches);
    cachedBatchesRaw = raw;
    cachedBatchesParsed = batches;
    window.localStorage.setItem(BATCHES_KEY, raw);
    notifySubscribers();
  } catch {
    // ignore storage quota errors
  }
}
