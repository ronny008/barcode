export type LayerKind =
  | "text"
  | "variable"
  | "veg-mark"
  | "table"
  | "barcode"
  | "shape"
  | "serial"
  | "nutrition";

export type TextAlign = "left" | "center" | "right";

export interface StudioLayer {
  id: string;
  name: string;
  typeLabel: string;
  kind: LayerKind;
  visible: boolean;
  locked: boolean;
  x: string;
  y: string;
  width: string;
  rotation: string;
  sourceVariable: string;
  fallbackText: string;
  format: string;
  fontFamily: string;
  fontSize: string;
  fontWeight: string;
  align: TextAlign;
}

export const INITIAL_STUDIO_LAYERS: StudioLayer[] = [
  {
    id: "product-title",
    name: "Product Title",
    typeLabel: "Dynamic Text",
    kind: "variable",
    visible: true,
    locked: false,
    x: "4.0",
    y: "4.0",
    width: "52.0",
    rotation: "0°",
    sourceVariable: "{{product.name}}",
    fallbackText: "Product Name",
    format: "Plain Text",
    fontFamily: "Instrument Sans",
    fontSize: "12 pt",
    fontWeight: "Bold",
    align: "left",
  },
  {
    id: "fssai-veg-mark",
    name: "FSSAI Veg Mark",
    typeLabel: "Compliance Mark",
    kind: "veg-mark",
    visible: true,
    locked: true,
    x: "66.5",
    y: "4.5",
    width: "4.5",
    rotation: "0°",
    sourceVariable: "{{product.dietaryType}}",
    fallbackText: "VEG",
    format: "FSSAI Symbol",
    fontFamily: "Instrument Sans",
    fontSize: "10 pt",
    fontWeight: "Medium",
    align: "center",
  },
  {
    id: "mrp-price",
    name: "MRP Price",
    typeLabel: "Dynamic Text",
    kind: "variable",
    visible: true,
    locked: false,
    x: "44.5",
    y: "14.0",
    width: "26.5",
    rotation: "0°",
    sourceVariable: "{{product.mrp}}",
    fallbackText: "0.00",
    format: "Currency (₹ 0.00)",
    fontFamily: "Instrument Sans",
    fontSize: "11 pt",
    fontWeight: "Semibold",
    align: "right",
  },
  {
    id: "batch-dates",
    name: "Batch & Dates",
    typeLabel: "Data Grid",
    kind: "table",
    visible: true,
    locked: false,
    x: "4.0",
    y: "23.0",
    width: "67.0",
    rotation: "0°",
    sourceVariable: "{{batch.*}}",
    fallbackText: "B-000000-A",
    format: "Date (DD MMM YYYY)",
    fontFamily: "Instrument Sans",
    fontSize: "8.5 pt",
    fontWeight: "Medium",
    align: "left",
  },
  {
    id: "ingredients",
    name: "Ingredients",
    typeLabel: "Dynamic Text",
    kind: "text",
    visible: true,
    locked: false,
    x: "4.0",
    y: "33.5",
    width: "67.0",
    rotation: "0°",
    sourceVariable: "{{product.ingredients}}",
    fallbackText: "See package for ingredients",
    format: "Plain Text",
    fontFamily: "Instrument Sans",
    fontSize: "8 pt",
    fontWeight: "Regular",
    align: "left",
  },
  {
    id: "ean13-barcode",
    name: "EAN-13 Barcode",
    typeLabel: "1D Barcode",
    kind: "barcode",
    visible: true,
    locked: false,
    x: "43.0",
    y: "39.5",
    width: "28.0",
    rotation: "0°",
    sourceVariable: "{{product.barcode}}",
    fallbackText: "8901234567890",
    format: "EAN-13",
    fontFamily: "Geist Mono",
    fontSize: "8 pt",
    fontWeight: "Regular",
    align: "center",
  },
];

export const STUDIO_SAMPLE_DATA = {
  organizationName: "BOULANGERIE & CO.",
  productName: "Artisan Sourdough Loaf",
  netWeight: "400 g",
  mrp: "180.00",
  batchNumber: "B-261201-A",
  manufacturingDate: "01 Dec 2026",
  expiryDate: "05 Dec 2026",
  ingredients: "Unbleached Wheat Flour, Water, Sea Salt, Sourdough Culture.",
  fssai: "11524036000842",
  barcode: "8901234567890",
  serial: "SN-261201-0042",
  nutrition: {
    servingSize: "100 g",
    energy: "264 kcal",
    energyRda: "13%",
    protein: "8.9 g",
    carbs: "49.0 g",
    totalSugars: "1.8 g",
    addedSugars: "0.0 g",
    addedSugarsRda: "0%",
    totalFat: "3.2 g",
    totalFatRda: "5%",
    satFat: "1.4 g",
    satFatRda: "6%",
    sodium: "420 mg",
    sodiumRda: "21%",
  },
};
