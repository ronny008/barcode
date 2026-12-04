import type { Metadata } from "next";
import { QuickPrintWorkspace } from "./quick-print/_components/quick-print-workspace";

export const metadata: Metadata = {
  title: "Quick Print | LabelCraft Pro",
  description:
    "Select product, batch, and copies to print thermal FSSAI food labels immediately.",
};

export default function Home() {
  return <QuickPrintWorkspace />;
}
