export type QueueJobState =
  | "Processing"
  | "Submitted"
  | "Printed"
  | "Failed"
  | "Cancelled";

export interface QueueJob {
  id: string;
  productName: string;
  batchAndSize: string;
  printerAndAgent: string;
  copies: number;
  priority: "High" | "Normal";
  state: QueueJobState;
}

export const INITIAL_QUEUE_JOBS: QueueJob[] = [];
