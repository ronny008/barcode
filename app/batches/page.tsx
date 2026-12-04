import type { Metadata } from "next";
import { BatchesWorkspace } from "./_components/batches-workspace";

export const metadata: Metadata = {
  title: "Batches | LabelCraft Pro",
  description:
    "Production batches, expiry tracking, and batch-wise label printing.",
};

export default function BatchesPage() {
  return <BatchesWorkspace />;
}
