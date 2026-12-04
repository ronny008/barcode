import type { Metadata } from "next";
import { PrintersAgentsWorkspace } from "./_components/printers-agents-workspace";

export const metadata: Metadata = {
  title: "Printers & Agents | LabelCraft Pro",
  description:
    "Capability-based printer profiles and Windows desktop agent pairing.",
};

export default function PrintersAgentsPage() {
  return <PrintersAgentsWorkspace />;
}
