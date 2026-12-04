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

export const PRODUCTS: ProductSku[] = [
  {
    id: "bak-sd-400",
    name: "Artisan Sourdough Loaf",
    shortName: "Artisan Sourdough Loaf",
    sku: "BAK-SD-400",
    weight: "400 g",
    mrp: "180.00",
    ean13: "8901234567892",
    ingredients:
      "Unbleached Wheat Flour, Water, Sea Salt, Sourdough Culture.",
    allergen: "Contains Wheat (Gluten).",
    isVeg: true,
    batches: [
      {
        id: "b-261201-a",
        batchNo: "B-261201-A",
        mfgDate: "01 Dec 2026",
        useByDate: "05 Dec 2026",
        unitsLeft: 240,
        shelfLifeDays: 4,
      },
      {
        id: "b-261202-a",
        batchNo: "B-261202-A",
        mfgDate: "02 Dec 2026",
        useByDate: "06 Dec 2026",
        unitsLeft: 180,
        shelfLifeDays: 4,
      },
    ],
  },
  {
    id: "bak-cr-240",
    name: "Butter Croissant (4-Pack)",
    shortName: "Butter Croissant",
    sku: "BAK-CR-240",
    weight: "240 g",
    mrp: "220.00",
    ean13: "8901234567908",
    ingredients:
      "Refined Wheat Flour, Cultured Butter (28%), Milk, Sugar, Yeast, Salt.",
    allergen: "Contains Wheat (Gluten), Milk.",
    isVeg: true,
    batches: [
      {
        id: "b-261201-b",
        batchNo: "B-261201-B",
        mfgDate: "01 Dec 2026",
        useByDate: "04 Dec 2026",
        unitsLeft: 160,
        shelfLifeDays: 3,
      },
    ],
  },
  {
    id: "grn-al-250",
    name: "Roasted Almond Granola",
    shortName: "Almond Granola",
    sku: "GRN-AL-250",
    weight: "250 g",
    mrp: "340.00",
    ean13: "8901234567915",
    ingredients:
      "Rolled Oats, Roasted Almonds (18%), Honey, Coconut Oil, Cinnamon, Sea Salt.",
    allergen: "Contains Tree Nuts (Almonds).",
    isVeg: true,
    batches: [
      {
        id: "b-261129-a",
        batchNo: "B-261129-A",
        mfgDate: "29 Nov 2026",
        useByDate: "27 Feb 2027",
        unitsLeft: 320,
        shelfLifeDays: 90,
      },
    ],
  },
  {
    id: "snk-lv-150",
    name: "Whole Wheat Herb Lavash",
    shortName: "Whole Wheat Herb Lavash",
    sku: "SNK-LV-150",
    weight: "150 g",
    mrp: "145.00",
    ean13: "8901234567922",
    ingredients:
      "Whole Wheat Flour, Olive Oil, Sesame Seeds, Oregano, Rosemary, Sea Salt.",
    allergen: "Contains Wheat (Gluten), Sesame.",
    isVeg: true,
    batches: [
      {
        id: "b-261130-c",
        batchNo: "B-261130-C",
        mfgDate: "30 Nov 2026",
        useByDate: "14 Jan 2027",
        unitsLeft: 210,
        shelfLifeDays: 45,
      },
    ],
  },
  {
    id: "bak-bg-280",
    name: "Multigrain Seeded Baguette",
    shortName: "Seeded Baguette",
    sku: "BAK-BG-280",
    weight: "280 g",
    mrp: "130.00",
    ean13: "8901234567939",
    ingredients:
      "Whole Wheat Flour, Flaxseed, Sunflower Seeds, Rolled Oats, Yeast, Sea Salt.",
    allergen: "Contains Wheat (Gluten), Sesame.",
    isVeg: true,
    batches: [
      {
        id: "b-261201-d",
        batchNo: "B-261201-D",
        mfgDate: "01 Dec 2026",
        useByDate: "03 Dec 2026",
        unitsLeft: 24,
        shelfLifeDays: 2,
      },
    ],
  },
];

export const LABEL_TEMPLATES: LabelTemplate[] = [
  {
    id: "fssai-75x50",
    name: "FSSAI Food Pack — 75×50 mm (Die-Cut)",
    dimensions: "75 × 50 mm",
    mediaType: "Thermal Die-Cut",
  },
  {
    id: "fssai-50x30",
    name: "FSSAI Compact — 50×30 mm (Thermal)",
    dimensions: "50 × 30 mm",
    mediaType: "Thermal Roll",
  },
  {
    id: "shelf-60x40",
    name: "Bakery Shelf Tag — 60×40 mm (Matte)",
    dimensions: "60 × 40 mm",
    mediaType: "Matte Polypropylene",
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

export const INITIAL_PRINT_JOBS: PrintJob[] = [
  {
    id: "#PJ-8492",
    productAndBatch: "Butter Croissant • B-261201-B",
    copies: 80,
    status: "Printed",
  },
  {
    id: "#PJ-8491",
    productAndBatch: "Almond Granola • B-261129-A",
    copies: 150,
    status: "Submitted",
  },
];
