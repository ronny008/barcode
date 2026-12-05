export interface ProductBatch {
  id: string;
  batchNo: string;
  mfgDate: string;
  useByDate: string;
  unitsLeft: number;
  shelfLifeDays: number;
}

export interface ProductSku {
  id: string;
  name: string;
  shortName: string;
  sku: string;
  weight: string;
  mrp: string;
  ean13: string;
  ingredients: string;
  allergen: string;
  isVeg: boolean;
  batches: ProductBatch[];
}

export interface LabelTemplate {
  id: string;
  name: string;
  dimensions: string;
  mediaType: string;
}

export interface TargetPrinter {
  id: string;
  name: string;
  shortLabel: string;
  connection: string;
  language: string;
  dpi: string;
}

export interface PrintJob {
  id: string;
  productAndBatch: string;
  copies: number;
  status: "Printed" | "Submitted";
}

export const COMPANY_INFO = {
  name: "Boulangerie & Co.",
  uppercaseName: "BOULANGERIE & CO.",
  branchCode: "BLR-01",
  fssaiLicense: "11524036000842",
};

export const PRODUCTS: ProductSku[] = [];

export const LABEL_TEMPLATES: LabelTemplate[] = [
  {
    id: "fssai-75x50",
    name: "FSSAI Food Pack — 75×50 mm (Die-Cut)",
    dimensions: "75 × 50 mm",
    mediaType: "Thermal Die-Cut",
  },
  {
    id: "fssai-50x30",
    name: "Bakery Pouch — 50×30 mm (Thermal)",
    dimensions: "50 × 30 mm",
    mediaType: "Thermal Roll",
  },
  {
    id: "master-carton-100x75",
    name: "Master Carton — 100×75 mm (Shipping)",
    dimensions: "100 × 75 mm",
    mediaType: "Thermal Shipping",
  },
  {
    id: "fssai-nutrition-75x50",
    name: "FSSAI Nutrition Pack — 75×50 mm (Full)",
    dimensions: "75 × 50 mm",
    mediaType: "Thermal Die-Cut",
  },
  {
    id: "allergen-60x40",
    name: "Allergen & Ingredients — 60×40 mm (Matte)",
    dimensions: "60 × 40 mm",
    mediaType: "Matte Polypropylene",
  },
  {
    id: "pastry-seal-40x25",
    name: "Pastry Box Seal — 40×25 mm (Tamper-Evident)",
    dimensions: "40 × 25 mm",
    mediaType: "Tamper-Evident Roll",
  },
];

export const TARGET_PRINTERS: TargetPrinter[] = [
  {
    id: "zebra-zd421",
    name: "Zebra ZD421 (USB • ZPL • 300 DPI)",
    shortLabel: "Zebra ZD421 ZPL • 300 DPI",
    connection: "USB",
    language: "ZPL",
    dpi: "300 DPI",
  },
  {
    id: "tsc-te244",
    name: "TSC TE244 (LAN • TSPL • 203 DPI)",
    shortLabel: "TSC TE244 TSPL • 203 DPI",
    connection: "LAN",
    language: "TSPL",
    dpi: "203 DPI",
  },
];

export const INITIAL_PRINT_JOBS: PrintJob[] = [];
