import type { Metadata } from "next";
import { SettingsWorkspace } from "./_components/settings-workspace";

export const metadata: Metadata = {
  title: "Settings | LabelCraft Pro",
  description:
    "Organization profile, team roles, subscription billing, and API keys.",
};

export default function SettingsPage() {
  return <SettingsWorkspace />;
}
