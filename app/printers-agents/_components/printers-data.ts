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

export const INITIAL_AGENTS: DesktopAgent[] = [
  {
    id: "win-pack-01",
    name: "WIN-PACK-01",
    status: "Online",
    details: "Windows 11 • Electron Agent v2.4.1 • 2 Printers",
    actionLabel: "Discover",
  },
  {
    id: "win-dispatch-02",
    name: "WIN-DISPATCH-02",
    status: "Offline",
    details: "Windows 10 • Electron Agent v2.4.0 • 1 Printer",
    actionLabel: "Logs",
  },
];

export const INITIAL_PRINTERS: ConfiguredPrinter[] = [
  {
    id: "zebra-zd421",
    name: "Zebra ZD421",
    status: "Ready",
    language: "ZPL",
    dpi: "300 DPI",
    connection: "USB",
    isDefault: true,
    mediaSummary: "Media: 75 × 50 mm Die-Cut • Density: 12 • Speed: 4 ips",
    leftAction: "Calibrate",
  },
  {
    id: "tsc-te244",
    name: "TSC TE244",
    status: "Media Low",
    language: "TSPL",
    dpi: "203 DPI",
    connection: "LAN",
    isDefault: false,
    mediaSummary: "Media: 50 × 30 mm Pouch • Density: 10 • Speed: 5 ips",
    leftAction: "Calibrate",
  },
  {
    id: "epson-tm-t88vi",
    name: "Epson TM-T88VI",
    status: "Ready",
    language: "ESC/POS",
    dpi: "180 DPI",
    connection: "USB",
    isDefault: false,
    mediaSummary: "Media: 80 mm Continuous Roll • Receipt & Order Slips",
    leftAction: "Settings",
  },
];
