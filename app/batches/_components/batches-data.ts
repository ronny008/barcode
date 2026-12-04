export type BatchStatus = "4 days left" | "3 days left" | "Expiring" | "Fresh";

export interface BatchRecord {
  id: string;
  batchNo: string;
  productName: string;
  sku: string;
  weight: string;
  mfgDate: string;
  useByDate: string;
  qty: number;
  mrp: string;
  status: BatchStatus;
  isNearExpiry: boolean;
}

export const INITIAL_BATCHES: BatchRecord[] = [
  {
    id: "b-261201-a",
    batchNo: "B-261201-A",
    productName: "Artisan Sourdough Loaf",
    sku: "BAK-SD-400",
    weight: "400 g",
    mfgDate: "01 Dec 2026",
    useByDate: "05 Dec 2026",
    qty: 240,
    mrp: "180.00",
    status: "4 days left",
    isNearExpiry: true,
  },
  {
    id: "b-261201-b",
    batchNo: "B-261201-B",
    productName: "Butter Croissant (4-Pack)",
    sku: "BAK-CR-240",
    weight: "240 g",
    mfgDate: "01 Dec 2026",
    useByDate: "04 Dec 2026",
    qty: 110,
    mrp: "220.00",
    status: "3 days left",
    isNearExpiry: true,
  },
  {
    id: "b-261130-c",
    batchNo: "B-261130-C",
    productName: "Artisan Sourdough Loaf",
    sku: "BAK-SD-400",
    weight: "400 g",
    mfgDate: "30 Nov 2026",
    useByDate: "04 Dec 2026",
    qty: 48,
    mrp: "180.00",
    status: "Expiring",
    isNearExpiry: true,
  },
  {
    id: "b-261129-a",
    batchNo: "B-261129-A",
    productName: "Roasted Almond Granola",
    sku: "GRN-AL-250",
    weight: "250 g",
    mfgDate: "29 Nov 2026",
    useByDate: "28 Feb 2027",
    qty: 320,
    mrp: "340.00",
    status: "Fresh",
    isNearExpiry: false,
  },
];
