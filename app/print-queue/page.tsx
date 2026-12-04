import type { Metadata } from "next";
import { PrintQueueWorkspace } from "./_components/print-queue-workspace";

export const metadata: Metadata = {
  title: "Print Queue | LabelCraft Pro",
  description:
    "Track thermal print job states, retry failures, and verify physical completion.",
};

export default function PrintQueuePage() {
  return <PrintQueueWorkspace />;
}
