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

export const INITIAL_QUEUE_JOBS: QueueJob[] = [
  {
    id: "#PJ-8494",
    productName: "Artisan Sourdough Loaf",
    batchAndSize: "B-261201-A • 75×50 mm",
    printerAndAgent: "Zebra ZD421 (WIN-PACK-01)",
    copies: 50,
    priority: "High",
    state: "Processing",
  },
  {
    id: "#PJ-8493",
    productName: "Whole Wheat Herb Lavash",
    batchAndSize: "B-261201-D • 50×30 mm",
    printerAndAgent: "TSC TE244 (WIN-PACK-01)",
    copies: 120,
    priority: "Normal",
    state: "Submitted",
  },
  {
    id: "#PJ-8492",
    productName: "Butter Croissant (4-Pack)",
    batchAndSize: "B-261201-B • 50×30 mm",
    printerAndAgent: "Zebra ZD421 (WIN-PACK-01)",
    copies: 80,
    priority: "Normal",
    state: "Printed",
  },
  {
    id: "#PJ-8490",
    productName: "Multigrain Seeded Baguette",
    batchAndSize: "B-261130-F • 75×50 mm",
    printerAndAgent: "TSC TE244 (Media Out)",
    copies: 40,
    priority: "Normal",
    state: "Failed",
  },
];
