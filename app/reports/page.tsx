import type { Metadata } from "next";
import { ReportsWorkspace } from "./_components/reports-workspace";

export const metadata: Metadata = {
  title: "Reports | LabelCraft Pro",
  description:
    "Label metering, printer utilization, and batch compliance analytics.",
};

export default function ReportsPage() {
  return <ReportsWorkspace />;
}
