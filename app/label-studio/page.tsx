import type { Metadata } from "next";
import { LabelStudioWorkspace } from "./_components/label-studio-workspace";

export const metadata: Metadata = {
  title: "Label Studio | LabelCraft Pro",
  description:
    "Design and configure FSSAI thermal label templates with live data bindings.",
};

export default function LabelStudioPage() {
  return <LabelStudioWorkspace />;
}
