export interface DesktopAgent {
  id: string;
  name: string;
  status: "Online" | "Offline";
  details: string;
  actionLabel: "Discover" | "Logs";
}

export interface ConfiguredPrinter {
  id: string;
  name: string;
  status: "Ready" | "Media Low";
  language: string;
  dpi: string;
  connection: string;
  isDefault?: boolean;
  mediaSummary: string;
  leftAction: "Calibrate" | "Settings";
}

export const INITIAL_AGENTS: DesktopAgent[] = [];

export const INITIAL_PRINTERS: ConfiguredPrinter[] = [];
