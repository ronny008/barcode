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

export const INITIAL_BATCHES: BatchRecord[] = [];
