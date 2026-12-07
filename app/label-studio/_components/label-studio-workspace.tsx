"use client";

import React, {
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  Undo2,
  Redo2,
  Grid3X3,
  Eye,
  EyeOff,
  Save,
  Type,
  Braces,
  Barcode,
  QrCode,
  Image as ImageIcon,
  Square,
  Table2,
  Hash,
  Lock,
  Unlock,
  CheckCircle2,
  AlignLeft,
  AlignCenter,
  AlignRight,
  ChevronDown,
  Menu,
  X,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { NavSection, QuickPrintSidebar } from "@/app/quick-print/_components/sidebar";
import { ThemeToggle } from "@/components/theme-toggle";
import { Ean13Barcode } from "@/app/quick-print/_components/ean13-barcode";
import {
  getSavedTemplatesSnapshot,
  getStudioLayersSnapshot,
  SavedTemplateRecord,
  saveStudioLayers,
  saveTemplateRecord,
  subscribeProducts,
} from "@/lib/product-store";
import { LABEL_TEMPLATES } from "@/app/quick-print/_components/data";
import {
  INITIAL_STUDIO_LAYERS,
  STUDIO_SAMPLE_DATA,
  StudioLayer,
  TextAlign,
} from "./studio-data";

type Unit = "mm" | "in" | "px";

const DESIGN_OBJECTS: {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "text", label: "Text", icon: Type },
  { id: "variable", label: "Variable", icon: Braces },
  { id: "barcode", label: "Barcode", icon: Barcode },
  { id: "qr", label: "QR Code", icon: QrCode },
  { id: "image", label: "Image", icon: ImageIcon },
  { id: "shape", label: "Shape", icon: Square },
  { id: "table", label: "Table", icon: Table2 },
  { id: "serial", label: "Serial No.", icon: Hash },
];

function LayerIcon({ layer }: { layer: StudioLayer }) {
  switch (layer.id) {
    case "product-title":
      return <Type className="size-3.5 text-slate-500" />;
    case "fssai-veg-mark":
      return <CheckCircle2 className="size-3.5 text-emerald-600" />;
    case "mrp-price":
      return <span className="w-3.5 text-center text-[12px] font-semibold text-blue-600">₹</span>;
    case "batch-dates":
      return <Table2 className="size-3.5 text-slate-500" />;
    case "ingredients":
      return <AlignLeft className="size-3.5 text-slate-500" />;
    case "ean13-barcode":
      return <Barcode className="size-3.5 text-slate-500" />;
    default:
      return <Type className="size-3.5 text-slate-500" />;
  }
}

export function LabelStudioWorkspace() {
  const [activeNav, setActiveNav] = useState<NavSection>("label-studio");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const savedLayers = useSyncExternalStore(
    subscribeProducts,
    () => getStudioLayersSnapshot(INITIAL_STUDIO_LAYERS),
    () => INITIAL_STUDIO_LAYERS
  );

  const [draftLayers, setDraftLayers] = useState<StudioLayer[] | null>(null);
  const [history, setHistory] = useState<StudioLayer[][]>([]);
  const [redoStack, setRedoStack] = useState<StudioLayer[][]>([]);
  const [selectedLayerId, setSelectedLayerId] = useState<string>("mrp-price");

  const layers = draftLayers ?? savedLayers;
  const hasUnsavedChanges = draftLayers !== null;

  const [unit, setUnit] = useState<Unit>("mm");
  const [snapEnabled, setSnapEnabled] = useState(true);
  const [zoom, setZoom] = useState(150);
  const [previewSample, setPreviewSample] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [editingBatchInline, setEditingBatchInline] = useState(false);
  const [batchFields, setBatchFields] = useState({
    batchNo: STUDIO_SAMPLE_DATA.batchNumber,
    mfgDate: STUDIO_SAMPLE_DATA.manufacturingDate,
    useBy: STUDIO_SAMPLE_DATA.expiryDate,
  });
  const [editingNutritionInline, setEditingNutritionInline] = useState(false);
  const [nutritionData, setNutritionData] = useState(
    STUDIO_SAMPLE_DATA.nutrition
  );
  const [dragPreview, setDragPreview] = useState<{
    id: string;
    x: string;
    y: string;
  } | null>(null);
  const dragRef = useRef<{
    id: string;
    startClientX: number;
    startClientY: number;
    startXmm: number;
    startYmm: number;
    moved: boolean;
  } | null>(null);
  const [resizePreview, setResizePreview] = useState<{
    id: string;
    width: string;
  } | null>(null);
  const resizeRef = useRef<{
    id: string;
    startClientX: number;
    startWidthMm: number;
    dir: -1 | 1;
    moved: boolean;
  } | null>(null);
  const [canvasSize, setCanvasSize] = useState({ widthMm: 75, heightMm: 50 });
  const [canvasOffset, setCanvasOffset] = useState({ x: 0, y: 0 });
  const canvasDragRef = useRef<{
    startClientX: number;
    startClientY: number;
    startX: number;
    startY: number;
  } | null>(null);
  const canvasResizeRef = useRef<{
    startClientX: number;
    startClientY: number;
    startW: number;
    startH: number;
    axis: "x" | "y" | "both";
  } | null>(null);

  // Save Template modal
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [activeTemplateId, setActiveTemplateId] = useState("fssai-75x50");
  const [templateName, setTemplateName] = useState(
    "FSSAI Food Pack — 75×50 mm (Die-Cut)"
  );
  const [templateVersion, setTemplateVersion] = useState("v2.4");
  const [saveAsNew, setSaveAsNew] = useState(false);

  const defaultTemplates: SavedTemplateRecord[] = useMemo(() => {
    const pick = (ids: string[]) =>
      INITIAL_STUDIO_LAYERS.filter((l) => ids.includes(l.id));

    const nutritionLayer: StudioLayer = {
      id: "nutrition-facts",
      name: "Nutrition Facts",
      typeLabel: "FSSAI Table",
      kind: "nutrition",
      visible: true,
      locked: false,
      x: "4.0",
      y: "25.0",
      width: "67.0",
      rotation: "0°",
      sourceVariable: "{{nutrition.*}}",
      fallbackText: "Per 100 g",
      format: "Plain Text",
      fontFamily: "Instrument Sans",
      fontSize: "7.5 pt",
      fontWeight: "Regular",
      align: "left",
    };

    const serialLayer: StudioLayer = {
      id: "serial-carton",
      name: "Serial No. Layer",
      typeLabel: "Serial No.",
      kind: "serial",
      visible: true,
      locked: false,
      x: "4.0",
      y: "35.0",
      width: "40.0",
      rotation: "0°",
      sourceVariable: "{{job.serial}}",
      fallbackText: "Serial No.",
      format: "Plain Text",
      fontFamily: "Geist Mono",
      fontSize: "9 pt",
      fontWeight: "Medium",
      align: "left",
    };

    const layersById: Record<string, StudioLayer[]> = {
      "fssai-75x50": INITIAL_STUDIO_LAYERS,
      "fssai-50x30": pick([
        "product-title",
        "fssai-veg-mark",
        "mrp-price",
        "batch-dates",
        "ean13-barcode",
      ]),
      "master-carton-100x75": [
        ...pick(["product-title", "batch-dates", "ean13-barcode"]),
        serialLayer,
      ],
      "fssai-nutrition-75x50": [...INITIAL_STUDIO_LAYERS, nutritionLayer],
      "allergen-60x40": pick([
        "product-title",
        "fssai-veg-mark",
        "ingredients",
        "batch-dates",
      ]),
      "pastry-seal-40x25": pick([
        "product-title",
        "fssai-veg-mark",
        "mrp-price",
      ]),
    };

    return LABEL_TEMPLATES.map((t, idx) => ({
      id: t.id,
      name: t.name,
      version:
        idx === 0
          ? "v2.4"
          : idx === 1
            ? "v1.8"
            : idx === 2
              ? "v1.2"
              : "v1.0",
      dimensions: t.dimensions,
      mediaType: t.mediaType,
      layers: layersById[t.id] ?? INITIAL_STUDIO_LAYERS,
      updatedAt: "04 Dec 2026",
    }));
  }, []);

  const savedTemplates = useSyncExternalStore(
    subscribeProducts,
    () => getSavedTemplatesSnapshot(defaultTemplates),
    () => defaultTemplates
  );

  const handleSelectTemplate = (id: string) => {
    const found = savedTemplates.find((t) => t.id === id);
    if (!found) return;
    const dimMatch = /(\d+)\s*[×x]\s*(\d+)/i.exec(found.dimensions);
    if (dimMatch) {
      setCanvasSize({
        widthMm: parseInt(dimMatch[1], 10) || 75,
        heightMm: parseInt(dimMatch[2], 10) || 50,
      });
    }
    setCanvasOffset({ x: 0, y: 0 });
    setActiveTemplateId(found.id);
    setTemplateName(found.name);
    setTemplateVersion(found.version);
    setDraftLayers(found.layers);
    if (
      found.layers.length > 0 &&
      !found.layers.some((l) => l.id === selectedLayerId)
    ) {
      setSelectedLayerId(found.layers[0].id);
    }
    setHistory([]);
    setRedoStack([]);
    showToast(`Loaded "${found.name}" (${found.dimensions})`);
  };

  const selectedLayer = useMemo(() => {
    const base =
      layers.find((l) => l.id === selectedLayerId) ?? layers[2] ?? layers[0];
    if (dragPreview && dragPreview.id === base.id) {
      return { ...base, x: dragPreview.x, y: dragPreview.y };
    }
    if (resizePreview && resizePreview.id === base.id) {
      return { ...base, width: resizePreview.width };
    }
    return base;
  }, [layers, selectedLayerId, dragPreview, resizePreview]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  const commitLayerChange = (nextLayers: StudioLayer[]) => {
    setHistory((prev) => [...prev.slice(-19), layers]);
    setRedoStack([]);
    setDraftLayers(nextLayers);
  };

  const handleUndo = () => {
    if (history.length === 0) {
      showToast("Nothing to undo");
      return;
    }
    const previous = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));
    setRedoStack((prev) => [...prev, layers]);
    setDraftLayers(previous);
  };

  const handleRedo = () => {
    if (redoStack.length === 0) {
      showToast("Nothing to redo");
      return;
    }
    const next = redoStack[redoStack.length - 1];
    setRedoStack((prev) => prev.slice(0, -1));
    setHistory((prev) => [...prev, layers]);
    setDraftLayers(next);
  };

  const handleSaveTemplate = () => {
    setSaveModalOpen(true);
  };

  const handleConfirmSaveTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName =
      templateName.trim() || "FSSAI Food Pack — 75×50 mm (Die-Cut)";
    const cleanVersion = templateVersion.trim() || "v2.4";
    const id = saveAsNew
      ? `custom-${cleanName
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .slice(0, 24)}-${cleanVersion}`
      : activeTemplateId;

    saveStudioLayers(layers);
    saveTemplateRecord(
      {
        id,
        name: cleanName,
        version: cleanVersion,
        dimensions: `${canvasSize.widthMm} × ${canvasSize.heightMm} mm`,
        mediaType: "Thermal Die-Cut",
        layers,
        updatedAt: "Just now",
      },
      defaultTemplates
    );
    setActiveTemplateId(id);
    setDraftLayers(null);
    setSaveModalOpen(false);
    setSaveAsNew(false);
    showToast(`Saved "${cleanName}" (${cleanVersion}) to Quick Print`);
  };

  const handleAddObject = (obj: { id: string; label: string }) => {
    if (obj.id === "nutrition") {
      const existing = layers.find((l) => l.kind === "nutrition");
      if (existing) {
        setSelectedLayerId(existing.id);
        showToast("Nutrition Facts already on canvas");
        return;
      }
      const newLayer: StudioLayer = {
        id: "nutrition-facts",
        name: "Nutrition Facts",
        typeLabel: "FSSAI Table",
        kind: "nutrition",
        visible: true,
        locked: false,
        x: "4.0",
        y: "25.0",
        width: "67.0",
        rotation: "0°",
        sourceVariable: "{{nutrition.*}}",
        fallbackText: "Per 100 g",
        format: "Plain Text",
        fontFamily: "Instrument Sans",
        fontSize: "7.5 pt",
        fontWeight: "Regular",
        align: "left",
      };
      commitLayerChange([...layers, newLayer]);
      setSelectedLayerId(newLayer.id);
      showToast("Added Nutrition Facts table to canvas");
      return;
    }

    const newId = `${obj.id}-${layers.length + 1}`;
    const kindMap: Record<string, StudioLayer["kind"]> = {
      text: "text",
      variable: "variable",
      barcode: "barcode",
      shape: "shape",
      table: "table",
      serial: "serial",
    };
    const layerName =
      obj.id === "shape"
        ? "Shape Layer"
        : obj.id === "serial"
          ? "Serial No. Layer"
          : `${obj.label} Layer`;

    const newLayer: StudioLayer = {
      id: newId,
      name: layerName,
      typeLabel: obj.label,
      kind: kindMap[obj.id] ?? "text",
      visible: true,
      locked: false,
      x: "4.0",
      y: "22.0",
      width: obj.id === "shape" ? "67.0" : "30.0",
      rotation: "0°",
      sourceVariable:
        obj.id === "serial"
          ? "{{job.serial}}"
          : `{{custom.${obj.id}}}`,
      fallbackText: obj.label,
      format: "Plain Text",
      fontFamily: "Instrument Sans",
      fontSize: "9 pt",
      fontWeight: "Medium",
      align: "left",
    };
    commitLayerChange([...layers, newLayer]);
    setSelectedLayerId(newId);
    showToast(`Added ${layerName}`);
  };

  const toggleLayerLock = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    commitLayerChange(
      layers.map((layer) =>
        layer.id === id ? { ...layer, locked: !layer.locked } : layer
      )
    );
  };

  const updateSelectedLayer = (patch: Partial<StudioLayer>) => {
    commitLayerChange(
      layers.map((layer) =>
        layer.id === selectedLayer.id ? { ...layer, ...patch } : layer
      )
    );
  };

  const toggleLayerVisibility = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    commitLayerChange(
      layers.map((layer) =>
        layer.id === id ? { ...layer, visible: !layer.visible } : layer
      )
    );
  };

  const deleteLayer = (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const target = layers.find((l) => l.id === id);
    if (!target) return;
    if (layers.length <= 1) {
      showToast("At least 1 layer is required");
      return;
    }
    if (target.locked) {
      showToast(`Unlock "${target.name}" before deleting`);
      return;
    }
    const next = layers.filter((l) => l.id !== id);
    commitLayerChange(next);
    if (selectedLayerId === id && next[0]) {
      setSelectedLayerId(next[0].id);
    }
    showToast(`Deleted "${target.name}"`);
  };

  const stripBraces = (text: string) =>
    text.replace(/\{\{|\}\}/g, "").trim();

  const hasLayer = (id: string) => layers.some((l) => l.id === id);

  const isVisible = (id: string) =>
    layers.find((l) => l.id === id)?.visible ?? true;

  const isSelected = (id: string) => selectedLayer.id === id;

  const getLayerObj = (id: string) => {
    const base =
      layers.find((l) => l.id === id) ??
      INITIAL_STUDIO_LAYERS.find((l) => l.id === id);
    if (!base) return undefined;
    if (dragPreview && dragPreview.id === id) {
      return { ...base, x: dragPreview.x, y: dragPreview.y };
    }
    if (resizePreview && resizePreview.id === id) {
      return { ...base, width: resizePreview.width };
    }
    return base;
  };

  const handleResizePointerDown = (
    id: string,
    dir: -1 | 1,
    e: React.PointerEvent<HTMLSpanElement>
  ) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    const layer = layers.find((l) => l.id === id);
    if (!layer || layer.locked) return;

    e.currentTarget.setPointerCapture(e.pointerId);
    resizeRef.current = {
      id,
      startClientX: e.clientX,
      startWidthMm: parseFloat(layer.width) || 26.5,
      dir,
      moved: false,
    };
  };

  const handleResizePointerMove = (e: React.PointerEvent<HTMLSpanElement>) => {
    const resize = resizeRef.current;
    if (!resize) return;
    e.stopPropagation();
    const scale = (zoom / 150) * (410 / 75);
    const dxPx = (e.clientX - resize.startClientX) * resize.dir;
    if (!resize.moved && Math.abs(dxPx) > 2) {
      resize.moved = true;
    }
    if (!resize.moved) return;

    const rawW = Math.max(8, Math.min(72, resize.startWidthMm + dxPx / scale));
    const step = snapEnabled ? 0.5 : 0.1;
    const snappedW = Math.round(rawW / step) * step;

    setResizePreview({
      id: resize.id,
      width: snappedW.toFixed(1),
    });
  };

  const handleResizePointerUp = (e: React.PointerEvent<HTMLSpanElement>) => {
    const resize = resizeRef.current;
    if (!resize) return;
    e.stopPropagation();
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (resize.moved && resizePreview && resizePreview.id === resize.id) {
      commitLayerChange(
        layers.map((l) =>
          l.id === resize.id ? { ...l, width: resizePreview.width } : l
        )
      );
    }
    resizeRef.current = null;
    setResizePreview(null);
  };

  const renderResizeHandles = (id: string) => {
    if (!isSelected(id)) return null;
    return (
      <>
        <span
          onPointerDown={(e) => handleResizePointerDown(id, -1, e)}
          onPointerMove={handleResizePointerMove}
          onPointerUp={handleResizePointerUp}
          className="absolute -top-1 -left-1 z-10 size-2.5 cursor-nwse-resize border border-[#2563EB] bg-white"
          title="Drag to resize"
        />
        <span
          onPointerDown={(e) => handleResizePointerDown(id, 1, e)}
          onPointerMove={handleResizePointerMove}
          onPointerUp={handleResizePointerUp}
          className="absolute -top-1 -right-1 z-10 size-2.5 cursor-nesw-resize border border-[#2563EB] bg-white"
          title="Drag to resize"
        />
        <span
          onPointerDown={(e) => handleResizePointerDown(id, -1, e)}
          onPointerMove={handleResizePointerMove}
          onPointerUp={handleResizePointerUp}
          className="absolute -bottom-1 -left-1 z-10 size-2.5 cursor-nesw-resize border border-[#2563EB] bg-white"
          title="Drag to resize"
        />
        <span
          onPointerDown={(e) => handleResizePointerDown(id, 1, e)}
          onPointerMove={handleResizePointerMove}
          onPointerUp={handleResizePointerUp}
          className="absolute -right-1 -bottom-1 z-10 size-2.5 cursor-nwse-resize border border-[#2563EB] bg-white"
          title="Drag to resize"
        />
      </>
    );
  };

  const handleLayerPointerDown = (
    id: string,
    e: React.PointerEvent<HTMLElement>
  ) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    setSelectedLayerId(id);
    const layer = layers.find((l) => l.id === id);
    if (!layer || layer.locked) return;

    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startXmm: parseFloat(layer.x) || 0,
      startYmm: parseFloat(layer.y) || 0,
      moved: false,
    };
  };

  const handleLayerPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const scale = (zoom / 150) * (410 / 75);
    const dxPx = e.clientX - drag.startClientX;
    const dyPx = e.clientY - drag.startClientY;
    if (!drag.moved && Math.hypot(dxPx, dyPx) > 2) {
      drag.moved = true;
    }
    if (!drag.moved) return;

    const rawX = drag.startXmm + dxPx / scale;
    const rawY = drag.startYmm + dyPx / scale;
    const step = snapEnabled ? 0.5 : 0.1;
    const snappedX = Math.round(rawX / step) * step;
    const snappedY = Math.round(rawY / step) * step;

    setDragPreview({
      id: drag.id,
      x: snappedX.toFixed(1),
      y: snappedY.toFixed(1),
    });
  };

  const handleLayerPointerUp = (e: React.PointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (drag.moved && dragPreview && dragPreview.id === drag.id) {
      commitLayerChange(
        layers.map((l) =>
          l.id === drag.id ? { ...l, x: dragPreview.x, y: dragPreview.y } : l
        )
      );
    }
    dragRef.current = null;
    setDragPreview(null);
  };

  const handleCanvasDragStart = (e: React.PointerEvent<HTMLElement>) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    canvasDragRef.current = {
      startClientX: e.clientX,
      startClientY: e.clientY,
      startX: canvasOffset.x,
      startY: canvasOffset.y,
    };
  };

  const handleCanvasDragMove = (e: React.PointerEvent<HTMLElement>) => {
    const drag = canvasDragRef.current;
    if (!drag) return;
    setCanvasOffset({
      x: drag.startX + (e.clientX - drag.startClientX),
      y: drag.startY + (e.clientY - drag.startClientY),
    });
  };

  const handleCanvasDragEnd = (e: React.PointerEvent<HTMLElement>) => {
    if (!canvasDragRef.current) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    canvasDragRef.current = null;
  };

  const handleCanvasResizeStart = (
    axis: "x" | "y" | "both",
    e: React.PointerEvent<HTMLSpanElement>
  ) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    canvasResizeRef.current = {
      startClientX: e.clientX,
      startClientY: e.clientY,
      startW: canvasSize.widthMm,
      startH: canvasSize.heightMm,
      axis,
    };
  };

  const handleCanvasResizeMove = (e: React.PointerEvent<HTMLSpanElement>) => {
    const resize = canvasResizeRef.current;
    if (!resize) return;
    e.stopPropagation();
    const pxPerMm = (zoom / 150) * (410 / 75);
    const dxMm = (e.clientX - resize.startClientX) / pxPerMm;
    const dyMm = (e.clientY - resize.startClientY) / pxPerMm;

    setCanvasSize({
      widthMm:
        resize.axis === "y"
          ? resize.startW
          : Math.round(Math.max(40, Math.min(130, resize.startW + dxMm))),
      heightMm:
        resize.axis === "x"
          ? resize.startH
          : Math.round(Math.max(25, Math.min(100, resize.startH + dyMm))),
    });
  };

  const handleCanvasResizeEnd = (e: React.PointerEvent<HTMLSpanElement>) => {
    if (!canvasResizeRef.current) return;
    e.stopPropagation();
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    canvasResizeRef.current = null;
  };

  const getLayerStyle = (id: string): React.CSSProperties => {
    const layer = getLayerObj(id);
    if (!layer) return {};
    const def = INITIAL_STUDIO_LAYERS.find((l) => l.id === id);
    const PX_PER_MM = 410 / 75;
    const defX = def ? parseFloat(def.x) : 4.0;
    const defY = def ? parseFloat(def.y) : 22.0;
    const defW = def ? parseFloat(def.width) : 30.0;
    const curX = parseFloat(layer.x);
    const curY = parseFloat(layer.y);
    const curW = parseFloat(layer.width);
    const rot = parseFloat(layer.rotation) || 0;

    const dx = Number.isFinite(curX) ? (curX - defX) * PX_PER_MM : 0;
    const dy = Number.isFinite(curY) ? (curY - defY) * PX_PER_MM : 0;
    const hasCustomWidth =
      Number.isFinite(curW) && Math.abs(curW - defW) > 0.05;

    const weightMap: Record<string, number> = {
      Regular: 400,
      Medium: 500,
      Semibold: 600,
      Bold: 700,
    };

    const parsedPt = parseFloat(layer.fontSize);
    const hasCustomFontSize =
      def &&
      Number.isFinite(parsedPt) &&
      Math.abs(parsedPt - parseFloat(def.fontSize)) > 0.05;

    const style: React.CSSProperties = {
      transform:
        dx !== 0 || dy !== 0 || rot !== 0
          ? `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) rotate(${rot}deg)`
          : undefined,
      fontWeight: weightMap[layer.fontWeight] ?? undefined,
      fontFamily:
        layer.fontFamily === "Geist Mono"
          ? "var(--font-geist-mono), monospace"
          : layer.fontFamily === "Inter"
            ? "var(--font-sans), sans-serif"
            : undefined,
      fontSize: hasCustomFontSize
        ? `${(parsedPt * 1.15).toFixed(1)}px`
        : undefined,
      textAlign: layer.align,
    };

    if (hasCustomWidth || id === "ean13-barcode") {
      style.width = `${((Number.isFinite(curW) ? curW : defW) * PX_PER_MM).toFixed(1)}px`;
    }

    return style;
  };

  const selectionRing =
    "ring-2 ring-[#2563EB] bg-blue-50/35 relative";

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#F4F6F9] text-slate-900">
      {/* Desktop Sidebar */}
      <div className="hidden h-full lg:block">
        <QuickPrintSidebar
          activeNav={activeNav}
          onSelectNav={setActiveNav}
          queueCount={2}
        />
      </div>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 h-full">
            <QuickPrintSidebar
              activeNav={activeNav}
              onSelectNav={(nav) => {
                setActiveNav(nav);
                setMobileMenuOpen(false);
              }}
              queueCount={2}
            />
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="absolute top-3 right-3 rounded-[6px] p-1 text-slate-500 hover:bg-slate-200"
              aria-label="Close sidebar"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main Studio Shell */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Top Header */}
        <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-5 py-3 lg:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="inline-flex size-8 items-center justify-center rounded-[8px] border border-slate-200 text-slate-600 hover:bg-slate-50 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="size-4" />
            </button>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <h1 className="text-[18px] font-bold tracking-tight text-slate-950">
                Label Studio
              </h1>
              <div className="relative">
                <select
                  value={activeTemplateId}
                  onChange={(e) => handleSelectTemplate(e.target.value)}
                  aria-label="Select saved template"
                  className="h-7.5 appearance-none rounded-[7px] border border-slate-200 bg-slate-50/80 pr-7 pl-2.5 text-[12.5px] font-medium text-slate-600 transition-colors hover:bg-slate-100 focus:border-blue-500 focus:outline-none"
                >
                  {savedTemplates.map((tpl) => (
                    <option key={tpl.id} value={tpl.id}>
                      {tpl.name} ({tpl.version})
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute top-1/2 right-2 size-3.5 -translate-y-1/2 text-slate-400" />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3.5">
            <ThemeToggle />
            <div className="hidden items-center gap-2 rounded-full border border-slate-200 bg-slate-50/80 px-3 py-1.5 text-[12px] font-medium text-slate-700 sm:inline-flex">
              <span className="size-2 rounded-full bg-emerald-500" />
              <span>Zebra ZD421 ZPL • 300 DPI</span>
            </div>

            <div className="flex items-center gap-2.5 border-l border-slate-200 pl-3.5">
              <div className="flex size-8 items-center justify-center rounded-full bg-[#0F294A] text-[11.5px] font-bold text-white">
                AM
              </div>
              <div className="leading-tight">
                <div className="text-[12.5px] font-semibold text-slate-900">
                  Aarav Mehta
                </div>
                <div className="text-[11px] text-slate-500">
                  Printer Operator
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Sub-Toolbar */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-2 lg:px-5">
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Undo / Redo */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleUndo}
                disabled={history.length === 0}
                className="inline-flex size-7.5 items-center justify-center rounded-[6px] border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                title="Undo"
                aria-label="Undo"
              >
                <Undo2 className="size-3.5" />
              </button>
              <button
                type="button"
                onClick={handleRedo}
                disabled={redoStack.length === 0}
                className="inline-flex size-7.5 items-center justify-center rounded-[6px] border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                title="Redo"
                aria-label="Redo"
              >
                <Redo2 className="size-3.5" />
              </button>
            </div>

            <div className="h-4 w-px bg-slate-200" />

            {/* Units */}
            <div className="inline-flex items-center rounded-[7px] border border-slate-200 bg-slate-50 p-0.5">
              {(["mm", "in", "px"] as Unit[]).map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => setUnit(u)}
                  className={cn(
                    "rounded-[5px] px-2 py-0.5 text-[11.5px] font-medium transition-colors",
                    unit === u
                      ? "bg-white text-slate-900 shadow-2xs"
                      : "text-slate-500 hover:text-slate-800"
                  )}
                >
                  {u}
                </button>
              ))}
            </div>

            {/* Snap Toggle */}
            <button
              type="button"
              onClick={() => setSnapEnabled((v) => !v)}
              className={cn(
                "inline-flex h-7.5 items-center gap-1.5 rounded-[7px] border px-2.5 text-[12px] font-medium transition-colors",
                snapEnabled
                  ? "border-blue-300 bg-[#EFF6FF] text-[#1D4ED8]"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              )}
            >
              <Grid3X3 className="size-3.5" />
              <span>Snap</span>
            </button>

            {/* Zoom */}
            <button
              type="button"
              onClick={() =>
                setZoom((z) => (z === 150 ? 125 : z === 125 ? 100 : 150))
              }
              className="px-1.5 font-mono text-[12px] font-medium text-slate-600 hover:text-slate-900"
              title="Cycle zoom level"
            >
              {zoom}%
            </button>

            <div className="h-4 w-px bg-slate-200" />

            {/* Editable Canvas Size (mm) + Small / Medium / Large Presets */}
            <div className="hidden items-center gap-1.5 text-[11.5px] text-slate-500 sm:flex">
              <div className="inline-flex items-center rounded-[6px] border border-slate-200 bg-slate-50 p-0.5">
                {[
                  { label: "Small", w: 50, h: 30 },
                  { label: "Medium", w: 75, h: 50 },
                  { label: "Large", w: 100, h: 75 },
                ].map((preset) => {
                  const active =
                    canvasSize.widthMm === preset.w &&
                    canvasSize.heightMm === preset.h;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() =>
                        setCanvasSize({ widthMm: preset.w, heightMm: preset.h })
                      }
                      title={`${preset.label} (${preset.w}×${preset.h} mm)`}
                      className={cn(
                        "rounded-[4px] px-2 py-0.5 text-[11px] font-medium transition-colors",
                        active
                          ? "bg-white text-[#0F294A] shadow-2xs"
                          : "text-slate-600 hover:text-slate-900"
                      )}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
              <input
                type="number"
                min={30}
                max={150}
                value={canvasSize.widthMm}
                onChange={(e) =>
                  setCanvasSize((prev) => ({
                    ...prev,
                    widthMm: Math.max(
                      30,
                      Math.min(150, parseInt(e.target.value, 10) || 75)
                    ),
                  }))
                }
                aria-label="Canvas width in mm"
                className="h-7 w-12 rounded-[6px] border border-slate-200 bg-white px-1.5 text-center font-mono text-[11.5px] text-slate-900 focus:border-blue-500 focus:outline-none"
              />
              <span>×</span>
              <input
                type="number"
                min={20}
                max={120}
                value={canvasSize.heightMm}
                onChange={(e) =>
                  setCanvasSize((prev) => ({
                    ...prev,
                    heightMm: Math.max(
                      20,
                      Math.min(120, parseInt(e.target.value, 10) || 50)
                    ),
                  }))
                }
                aria-label="Canvas height in mm"
                className="h-7 w-12 rounded-[6px] border border-slate-200 bg-white px-1.5 text-center font-mono text-[11.5px] text-slate-900 focus:border-blue-500 focus:outline-none"
              />
              <span>mm</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {toast && (
              <span className="hidden rounded-full bg-emerald-50 px-2.5 py-1 text-[11.5px] font-medium text-emerald-700 ring-1 ring-emerald-200 sm:inline-block">
                {toast}
              </span>
            )}
            {hasUnsavedChanges && !toast && (
              <span className="hidden rounded-full bg-amber-50 px-2.5 py-1 text-[11.5px] font-medium text-amber-700 ring-1 ring-amber-200 sm:inline-block">
                Unsaved changes
              </span>
            )}
            <button
              type="button"
              onClick={() => setPreviewSample((v) => !v)}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-[8px] border px-3 text-[12.5px] font-medium transition-colors",
                previewSample
                  ? "border-blue-500 bg-[#EFF6FF] text-[#1D4ED8]"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              )}
            >
              <Eye className="size-3.5" />
              <span>Preview Sample Data</span>
            </button>
            <button
              type="button"
              onClick={handleSaveTemplate}
              className="inline-flex h-8 items-center gap-1.5 rounded-[8px] bg-[#0F294A] px-3.5 text-[12.5px] font-semibold text-white shadow-xs transition-colors hover:bg-[#163863]"
            >
              <Save className="size-3.5" />
              <span>{hasUnsavedChanges ? "Save Template*" : "Save Template"}</span>
            </button>
          </div>
        </div>

        {/* 3-Pane Studio Body */}
        <div className="flex min-h-0 flex-1 overflow-hidden">
          {/* Left Panel: Design Objects + Layers */}
          <aside className="hidden w-[240px] shrink-0 flex-col border-r border-slate-200 bg-white md:flex">
            <div className="flex-1 overflow-y-auto p-3.5">
              {/* Design Objects */}
              <div>
                <h2 className="text-[11.5px] font-semibold text-slate-700">
                  Design Objects
                </h2>
                <div className="mt-2 grid grid-cols-2 gap-1.5">
                  {DESIGN_OBJECTS.map((obj) => {
                    const Icon = obj.icon;
                    return (
                      <button
                        key={obj.id}
                        type="button"
                        onClick={() => handleAddObject(obj)}
                        className="flex h-8 items-center gap-1.5 rounded-[7px] border border-slate-200 bg-white px-2.5 text-left text-[12px] font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50"
                      >
                        <Icon className="size-3.5 shrink-0 text-slate-500" />
                        <span className="truncate">{obj.label}</span>
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() =>
                      handleAddObject({
                        id: "nutrition",
                        label: "Nutrition Facts",
                      })
                    }
                    className={cn(
                      "col-span-2 flex h-8 items-center justify-between rounded-[7px] border px-2.5 text-left text-[12px] font-medium transition-colors",
                      layers.some((l) => l.kind === "nutrition")
                        ? "border-blue-300 bg-[#EFF6FF] text-[#1D4ED8]"
                        : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                    )}
                  >
                    <span className="flex items-center gap-1.5">
                      <Table2 className="size-3.5 shrink-0" />
                      <span>Nutrition Facts</span>
                    </span>
                    {layers.some((l) => l.kind === "nutrition") && (
                      <span className="text-[10.5px] font-semibold text-blue-600">
                        Added
                      </span>
                    )}
                  </button>
                </div>
              </div>

              {/* Layers */}
              <div className="mt-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-[11.5px] font-semibold text-slate-700">
                    Layers ({layers.length})
                  </h2>
                  <span className="text-[11px] text-slate-400">Page 1</span>
                </div>

                <div className="mt-2 space-y-1">
                  {layers.map((layer) => {
                    const active = layer.id === selectedLayer.id;
                    return (
                      <div
                        key={layer.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => setSelectedLayerId(layer.id)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            setSelectedLayerId(layer.id);
                          }
                        }}
                        className={cn(
                          "flex cursor-pointer items-center justify-between rounded-[7px] border px-2.5 py-1.5 text-[12px] transition-colors",
                          active
                            ? "border-blue-400 bg-[#EFF6FF] font-semibold text-[#1D4ED8]"
                            : "border-transparent text-slate-700 hover:bg-slate-100/80"
                        )}
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <LayerIcon layer={layer} />
                          <span className="truncate">{layer.name}</span>
                        </span>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={(e) => toggleLayerLock(layer.id, e)}
                            className="rounded p-0.5 text-slate-400 hover:text-slate-700"
                            aria-label={
                              layer.locked ? "Unlock layer" : "Lock layer"
                            }
                          >
                            {layer.locked ? (
                              <Lock className="size-3 text-slate-500" />
                            ) : (
                              <Unlock className="size-3 text-slate-300" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={(e) => toggleLayerVisibility(layer.id, e)}
                            className="rounded p-0.5 text-slate-400 hover:text-slate-700"
                            aria-label={
                              layer.visible ? "Hide layer" : "Show layer"
                            }
                          >
                            {layer.visible ? (
                              <Eye className="size-3.5" />
                            ) : (
                              <EyeOff className="size-3.5 text-slate-300" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={(e) => deleteLayer(layer.id, e)}
                            className="rounded p-0.5 text-slate-300 hover:text-rose-600"
                            aria-label={`Delete ${layer.name}`}
                            title="Delete layer"
                          >
                            <Trash2 className="size-3" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Template Status Footer */}
            <div className="border-t border-slate-200 px-3.5 py-3">
              <div className="flex items-center justify-between">
                <span className="text-[11.5px] font-medium text-slate-500">
                  Template Status
                </span>
                <span className="inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200/80">
                  Approved
                </span>
              </div>
              <div className="mt-1 font-mono text-[11px] text-slate-500">
                {canvasSize.widthMm} × {canvasSize.heightMm} mm • Default
              </div>
            </div>
          </aside>

          {/* Center Canvas Area */}
          <main className="relative flex flex-1 items-center justify-center overflow-auto bg-[#EEF2F6] p-6 sm:p-10">
            <div
              className="origin-center"
              style={{
                transform: `translate(${canvasOffset.x}px, ${canvasOffset.y}px) scale(${zoom / 150})`,
              }}
            >
              {/* Canvas Drag Bar */}
              <div className="mb-2 ml-7 flex items-center justify-between gap-2">
                <div
                  onPointerDown={handleCanvasDragStart}
                  onPointerMove={handleCanvasDragMove}
                  onPointerUp={handleCanvasDragEnd}
                  className="inline-flex cursor-grab items-center gap-1.5 rounded-full border border-slate-200 bg-white/90 px-2.5 py-0.5 text-[10.5px] font-medium text-slate-600 shadow-2xs select-none active:cursor-grabbing"
                  title="Drag to move the canvas"
                >
                  <span>⋮⋮</span>
                  <span>
                    {canvasSize.widthMm} × {canvasSize.heightMm} mm Canvas
                  </span>
                </div>
                {(canvasOffset.x !== 0 ||
                  canvasOffset.y !== 0 ||
                  canvasSize.widthMm !== 75 ||
                  canvasSize.heightMm !== 50) && (
                  <button
                    type="button"
                    onClick={() => {
                      setCanvasOffset({ x: 0, y: 0 });
                      setCanvasSize({ widthMm: 75, heightMm: 50 });
                    }}
                    className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10.5px] font-medium text-blue-600 hover:bg-slate-50"
                  >
                    Reset Canvas
                  </button>
                )}
              </div>

              {/* Horizontal Ruler */}
              <div
                className="mb-1.5 ml-7 flex justify-between font-mono text-[10px] text-slate-400 select-none"
                style={{
                  width: `${Math.round(canvasSize.widthMm * (410 / 75))}px`,
                }}
              >
                <span>0</span>
                <span>{Math.round(canvasSize.widthMm * 0.2)}</span>
                <span>{Math.round(canvasSize.widthMm * 0.4)}</span>
                <span>{Math.round(canvasSize.widthMm * 0.6)}</span>
                <span>{Math.round(canvasSize.widthMm * 0.8)}</span>
                <span>{canvasSize.widthMm} mm</span>
              </div>

              <div className="flex items-stretch">
                {/* Vertical Ruler */}
                <div className="mr-2 flex w-5 flex-col justify-between py-0.5 text-right font-mono text-[10px] text-slate-400 select-none">
                  <span>0</span>
                  <span>{Math.round(canvasSize.heightMm / 2)}</span>
                  <span>{canvasSize.heightMm}</span>
                </div>

                {/* Label Canvas */}
                <div
                  onPointerDown={handleCanvasDragStart}
                  onPointerMove={handleCanvasDragMove}
                  onPointerUp={handleCanvasDragEnd}
                  className={cn(
                    "label-paper relative cursor-grab rounded-[6px] border border-slate-300 bg-white shadow-md active:cursor-grabbing",
                    canvasSize.widthMm <= 55
                      ? "p-2.5"
                      : canvasSize.widthMm >= 95
                        ? "p-5"
                        : "p-4"
                  )}
                  style={{
                    width: `${Math.round(canvasSize.widthMm * (410 / 75))}px`,
                    minHeight: `${Math.round(canvasSize.heightMm * (410 / 75))}px`,
                    backgroundImage: snapEnabled
                      ? "linear-gradient(to right, rgba(226, 232, 240, 0.45) 1px, transparent 1px), linear-gradient(to bottom, rgba(226, 232, 240, 0.45) 1px, transparent 1px)"
                      : undefined,
                    backgroundSize: snapEnabled ? "14px 14px" : undefined,
                  }}
                >
                  {/* Canvas Resize Handles (Right, Bottom, Corner) */}
                  <span
                    onPointerDown={(e) => handleCanvasResizeStart("x", e)}
                    onPointerMove={handleCanvasResizeMove}
                    onPointerUp={handleCanvasResizeEnd}
                    title="Drag to resize canvas width"
                    className="absolute top-3 -right-1.5 bottom-3 z-20 w-3 cursor-ew-resize"
                  />
                  <span
                    onPointerDown={(e) => handleCanvasResizeStart("y", e)}
                    onPointerMove={handleCanvasResizeMove}
                    onPointerUp={handleCanvasResizeEnd}
                    title="Drag to resize canvas height"
                    className="absolute right-3 -bottom-1.5 left-3 z-20 h-3 cursor-ns-resize"
                  />
                  <span
                    onPointerDown={(e) => handleCanvasResizeStart("both", e)}
                    onPointerMove={handleCanvasResizeMove}
                    onPointerUp={handleCanvasResizeEnd}
                    title="Drag corner to resize canvas"
                    className="absolute -right-1.5 -bottom-1.5 z-30 size-3.5 cursor-nwse-resize rounded-xs border border-blue-500 bg-white shadow-xs"
                  />
                  {/* Row 1: Organization + Product Title + Veg Mark */}
                  {(hasLayer("product-title") || hasLayer("fssai-veg-mark")) && (
                    <div className="flex items-start justify-between gap-3">
                      {hasLayer("product-title") ? (
                        <button
                          type="button"
                          onPointerDown={(e) =>
                            handleLayerPointerDown("product-title", e)
                          }
                          onPointerMove={handleLayerPointerMove}
                          onPointerUp={handleLayerPointerUp}
                          style={getLayerStyle("product-title")}
                          className={cn(
                            "cursor-grab rounded-[3px] px-1 py-0.5 text-left transition-colors select-none active:cursor-grabbing",
                            !isVisible("product-title") && "opacity-25",
                            isSelected("product-title") && selectionRing
                          )}
                        >
                          {renderResizeHandles("product-title")}
                          <div className="font-mono text-[9.5px] font-medium tracking-wider text-slate-500">
                            {STUDIO_SAMPLE_DATA.organizationName}
                          </div>
                          <div className="mt-0.5 text-[15px] leading-tight text-slate-950">
                            {(() => {
                              const raw =
                                getLayerObj("product-title")?.sourceVariable ||
                                "";
                              const clean = stripBraces(raw);
                              if (!clean || clean === "product.name") {
                                return STUDIO_SAMPLE_DATA.productName;
                              }
                              return clean;
                            })()}
                          </div>
                        </button>
                      ) : (
                        <div />
                      )}

                      {hasLayer("fssai-veg-mark") && (() => {
                        const vegLayer = getLayerObj("fssai-veg-mark");
                        const isNonVeg =
                          vegLayer?.fallbackText.toUpperCase() === "NON-VEG";
                        return (
                          <button
                            type="button"
                            onDoubleClick={(e) => {
                              e.stopPropagation();
                              commitLayerChange(
                                layers.map((l) =>
                                  l.id === "fssai-veg-mark"
                                    ? {
                                        ...l,
                                        fallbackText: isNonVeg
                                          ? "VEG"
                                          : "NON-VEG",
                                      }
                                    : l
                                )
                              );
                            }}
                            onPointerDown={(e) =>
                              handleLayerPointerDown("fssai-veg-mark", e)
                            }
                            onPointerMove={handleLayerPointerMove}
                            onPointerUp={handleLayerPointerUp}
                            style={getLayerStyle("fssai-veg-mark")}
                            className={cn(
                              "mt-0.5 flex size-4.5 shrink-0 cursor-grab items-center justify-center rounded-[2px] border-[1.5px] bg-white select-none active:cursor-grabbing",
                              isNonVeg
                                ? "border-red-600"
                                : "border-emerald-700",
                              !isVisible("fssai-veg-mark") && "opacity-25",
                              isSelected("fssai-veg-mark") && selectionRing
                            )}
                            title={
                              isNonVeg
                                ? "Non-Vegetarian (Double-click to switch to Veg)"
                                : "Vegetarian (Double-click to switch to Non-Veg)"
                            }
                          >
                            <span
                              className={cn(
                                "size-2 rounded-full",
                                isNonVeg ? "bg-red-600" : "bg-emerald-700"
                              )}
                            />
                          </button>
                        );
                      })()}
                    </div>
                  )}

                  {/* Row 2: Net Wt + MRP Price */}
                  <div className="mt-3.5 flex items-center justify-between gap-2">
                    <div className="text-[11px] text-slate-700">
                      Net Wt:{" "}
                      <span className="font-mono font-medium text-slate-900">
                        {previewSample
                          ? STUDIO_SAMPLE_DATA.netWeight
                          : "{{product.netWeight}}"}
                      </span>
                    </div>

                    {hasLayer("mrp-price") && (
                      <button
                        type="button"
                        onPointerDown={(e) =>
                          handleLayerPointerDown("mrp-price", e)
                        }
                        onPointerMove={handleLayerPointerMove}
                        onPointerUp={handleLayerPointerUp}
                        style={getLayerStyle("mrp-price")}
                        className={cn(
                          "cursor-grab rounded-[3px] px-2 py-1 transition-colors select-none active:cursor-grabbing",
                          !isVisible("mrp-price") && "opacity-25",
                          isSelected("mrp-price") && selectionRing
                        )}
                      >
                        {renderResizeHandles("mrp-price")}
                        <div className="text-[13px] text-slate-950">
                          {getLayerObj("mrp-price")?.format === "Plain Text"
                            ? ""
                            : "MRP ₹"}
                          {(() => {
                            const raw =
                              getLayerObj("mrp-price")?.sourceVariable || "";
                            const clean = stripBraces(raw);
                            if (!clean || clean === "product.mrp") {
                              return STUDIO_SAMPLE_DATA.mrp;
                            }
                            return clean;
                          })()}
                        </div>
                        <div className="text-[9px] font-normal text-slate-500">
                          (Incl. of all taxes)
                        </div>
                      </button>
                    )}
                  </div>

                  {/* Row 3: Batch & Dates */}
                  {hasLayer("batch-dates") && (
                    <div
                      role="button"
                      tabIndex={0}
                      onDoubleClick={(e) => {
                        e.stopPropagation();
                        setSelectedLayerId("batch-dates");
                        setEditingBatchInline(true);
                      }}
                      onPointerDown={(e) => {
                        if (editingBatchInline) return;
                        handleLayerPointerDown("batch-dates", e);
                      }}
                      onPointerMove={handleLayerPointerMove}
                      onPointerUp={handleLayerPointerUp}
                      style={getLayerStyle("batch-dates")}
                      title="Double-click to type Batch, Mfg. Date & Use By"
                      className={cn(
                        "mt-3 grid w-full grid-cols-3 gap-2 rounded-[5px] border border-slate-200/80 bg-slate-100/85 px-2.5 py-2 text-left transition-colors select-none",
                        editingBatchInline
                          ? "cursor-text"
                          : "cursor-grab active:cursor-grabbing",
                        !isVisible("batch-dates") && "opacity-25",
                        isSelected("batch-dates") && selectionRing
                      )}
                    >
                      {renderResizeHandles("batch-dates")}
                      <div className="min-w-0">
                        <div className="text-[9px] font-semibold text-slate-600">
                          Batch No.
                        </div>
                        {editingBatchInline ? (
                          <input
                            type="text"
                            autoFocus
                            value={batchFields.batchNo}
                            onPointerDown={(e) => e.stopPropagation()}
                            onChange={(e) =>
                              setBatchFields((prev) => ({
                                ...prev,
                                batchNo: e.target.value,
                              }))
                            }
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === "Escape") {
                                setEditingBatchInline(false);
                              }
                            }}
                            className="mt-0.5 w-full rounded border border-blue-400 bg-white px-1 py-0.5 font-mono text-[8.5px] text-slate-900 focus:outline-none"
                          />
                        ) : (
                          <div className="mt-0.5 text-[0.95em] leading-snug break-all text-slate-800">
                            {stripBraces(batchFields.batchNo) ||
                              STUDIO_SAMPLE_DATA.batchNumber}
                          </div>
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="text-[9px] font-semibold text-slate-600">
                          Mfg. Date
                        </div>
                        {editingBatchInline ? (
                          <input
                            type="text"
                            value={batchFields.mfgDate}
                            onPointerDown={(e) => e.stopPropagation()}
                            onChange={(e) =>
                              setBatchFields((prev) => ({
                                ...prev,
                                mfgDate: e.target.value,
                              }))
                            }
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === "Escape") {
                                setEditingBatchInline(false);
                              }
                            }}
                            className="mt-0.5 w-full rounded border border-blue-400 bg-white px-1 py-0.5 font-mono text-[8.5px] text-slate-900 focus:outline-none"
                          />
                        ) : (
                          <div className="mt-0.5 text-[0.95em] leading-snug break-all text-slate-800">
                            {stripBraces(batchFields.mfgDate) ||
                              STUDIO_SAMPLE_DATA.manufacturingDate}
                          </div>
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center justify-between text-[9px] font-semibold text-slate-600">
                          <span>Use By</span>
                          {editingBatchInline && (
                            <button
                              type="button"
                              onPointerDown={(e) => e.stopPropagation()}
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditingBatchInline(false);
                              }}
                              className="text-[8px] font-semibold text-blue-600 hover:underline"
                            >
                              Done
                            </button>
                          )}
                        </div>
                        {editingBatchInline ? (
                          <input
                            type="text"
                            value={batchFields.useBy}
                            onPointerDown={(e) => e.stopPropagation()}
                            onChange={(e) =>
                              setBatchFields((prev) => ({
                                ...prev,
                                useBy: e.target.value,
                              }))
                            }
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === "Escape") {
                                setEditingBatchInline(false);
                              }
                            }}
                            className="mt-0.5 w-full rounded border border-blue-400 bg-white px-1 py-0.5 font-mono text-[8.5px] text-slate-900 focus:outline-none"
                          />
                        ) : (
                          <div className="mt-0.5 text-[0.95em] leading-snug break-all text-slate-800">
                            {stripBraces(batchFields.useBy) ||
                              STUDIO_SAMPLE_DATA.expiryDate}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Row 4: Ingredients */}
                  {hasLayer("ingredients") && (
                    <button
                      type="button"
                      onPointerDown={(e) =>
                        handleLayerPointerDown("ingredients", e)
                      }
                      onPointerMove={handleLayerPointerMove}
                      onPointerUp={handleLayerPointerUp}
                      style={getLayerStyle("ingredients")}
                      className={cn(
                        "mt-3 block w-full cursor-grab rounded-[3px] px-1 py-0.5 text-left text-[10px] text-slate-700 transition-colors select-none active:cursor-grabbing",
                        !isVisible("ingredients") && "opacity-25",
                        isSelected("ingredients") && selectionRing
                      )}
                    >
                      <span className="font-semibold text-slate-800">
                        Ingredients:
                      </span>{" "}
                      <span className="font-mono text-[9.5px]">
                        {(() => {
                          const raw =
                            getLayerObj("ingredients")?.sourceVariable || "";
                          const clean = stripBraces(raw);
                          if (!clean || clean === "product.ingredients") {
                            return STUDIO_SAMPLE_DATA.ingredients;
                          }
                          return clean;
                        })()}
                      </span>
                    </button>
                  )}

                  {/* Dynamic Added Layers (Shapes, Serial No., Nutrition Facts, etc.) */}
                  {layers
                    .filter(
                      (l) =>
                        ![
                          "product-title",
                          "fssai-veg-mark",
                          "mrp-price",
                          "batch-dates",
                          "ingredients",
                          "ean13-barcode",
                        ].includes(l.id)
                    )
                    .map((layer) => {
                      if (layer.kind === "shape") {
                        return (
                          <button
                            key={layer.id}
                            type="button"
                            onPointerDown={(e) =>
                              handleLayerPointerDown(layer.id, e)
                            }
                            onPointerMove={handleLayerPointerMove}
                            onPointerUp={handleLayerPointerUp}
                            style={getLayerStyle(layer.id)}
                            className={cn(
                              "mt-2 block h-3.5 w-full cursor-grab rounded-[4px] border border-slate-400 bg-slate-100/75 transition-colors select-none active:cursor-grabbing",
                              !layer.visible && "opacity-25",
                              isSelected(layer.id) && selectionRing
                            )}
                            aria-label={layer.name}
                          />
                        );
                      }

                      if (layer.kind === "serial") {
                        return (
                          <button
                            key={layer.id}
                            type="button"
                            onPointerDown={(e) =>
                              handleLayerPointerDown(layer.id, e)
                            }
                            onPointerMove={handleLayerPointerMove}
                            onPointerUp={handleLayerPointerUp}
                            style={getLayerStyle(layer.id)}
                            className={cn(
                              "mt-2.5 block w-full cursor-grab rounded-[3px] px-1 py-0.5 text-left font-mono text-[10px] text-slate-800 transition-colors select-none active:cursor-grabbing",
                              !layer.visible && "opacity-25",
                              isSelected(layer.id) && selectionRing
                            )}
                          >
                            {previewSample
                              ? STUDIO_SAMPLE_DATA.serial
                              : layer.sourceVariable}
                          </button>
                        );
                      }

                      if (layer.kind === "nutrition") {
                        const n = nutritionData;
                        const nutritionRows: {
                          label: string;
                          valKey: keyof typeof nutritionData;
                          rdaKey?: keyof typeof nutritionData;
                          bold?: boolean;
                          indent?: boolean;
                        }[] = [
                          {
                            label: "Energy",
                            valKey: "energy",
                            rdaKey: "energyRda",
                            bold: true,
                          },
                          {
                            label: "Protein",
                            valKey: "protein",
                            bold: true,
                          },
                          {
                            label: "Carbohydrate",
                            valKey: "carbs",
                            bold: true,
                          },
                          {
                            label: "Total Sugars",
                            valKey: "totalSugars",
                            indent: true,
                          },
                          {
                            label: "Added Sugars",
                            valKey: "addedSugars",
                            rdaKey: "addedSugarsRda",
                            indent: true,
                          },
                          {
                            label: "Total Fat",
                            valKey: "totalFat",
                            rdaKey: "totalFatRda",
                            bold: true,
                          },
                          {
                            label: "Saturated Fat",
                            valKey: "satFat",
                            rdaKey: "satFatRda",
                            indent: true,
                          },
                          {
                            label: "Sodium",
                            valKey: "sodium",
                            rdaKey: "sodiumRda",
                            bold: true,
                          },
                        ];

                        return (
                          <div
                            key={layer.id}
                            role="button"
                            tabIndex={0}
                            onDoubleClick={(e) => {
                              e.stopPropagation();
                              setSelectedLayerId(layer.id);
                              setEditingNutritionInline(true);
                            }}
                            onPointerDown={(e) => {
                              if (editingNutritionInline) return;
                              handleLayerPointerDown(layer.id, e);
                            }}
                            onPointerMove={handleLayerPointerMove}
                            onPointerUp={handleLayerPointerUp}
                            style={getLayerStyle(layer.id)}
                            title="Double-click to edit Nutrition Facts"
                            className={cn(
                              "mt-2.5 block w-full rounded-[4px] border border-slate-300 bg-white p-2 text-left transition-colors select-none",
                              editingNutritionInline
                                ? "cursor-text"
                                : "cursor-grab active:cursor-grabbing",
                              !layer.visible && "opacity-25",
                              isSelected(layer.id) && selectionRing
                            )}
                          >
                            {renderResizeHandles(layer.id)}
                            <div className="flex items-center justify-between gap-2 border-b border-slate-300 pb-1">
                              <span className="text-[9px] font-bold tracking-wide text-slate-900 uppercase">
                                NUTRITIONAL INFORMATION
                              </span>
                              <div className="flex items-center gap-1.5 font-mono text-[8px] text-slate-600">
                                {isSelected(layer.id) && !editingNutritionInline && (
                                  <div
                                    className="inline-flex items-center rounded border border-slate-200 bg-slate-50 p-0.5 font-sans"
                                    onPointerDown={(e) => e.stopPropagation()}
                                  >
                                    {(["Table", "Column"] as const).map(
                                      (mode) => {
                                        const active =
                                          (layer.format === "Column"
                                            ? "Column"
                                            : "Table") === mode;
                                        return (
                                          <button
                                            key={mode}
                                            type="button"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              updateSelectedLayer({
                                                format: mode,
                                              });
                                            }}
                                            className={cn(
                                              "rounded-[2px] px-1.5 py-0.5 text-[7px] font-semibold transition-colors",
                                              active
                                                ? "bg-white text-[#0F294A] shadow-2xs"
                                                : "text-slate-500 hover:text-slate-800"
                                            )}
                                          >
                                            {mode}
                                          </button>
                                        );
                                      }
                                    )}
                                  </div>
                                )}
                                <span>Serving:</span>
                                {editingNutritionInline ? (
                                  <>
                                    <input
                                      type="text"
                                      value={n.servingSize}
                                      onPointerDown={(e) => e.stopPropagation()}
                                      onChange={(e) =>
                                        setNutritionData((prev) => ({
                                          ...prev,
                                          servingSize: e.target.value,
                                        }))
                                      }
                                      className="w-12 rounded border border-blue-400 bg-white px-1 py-0.5 text-[8px] text-slate-900 focus:outline-none"
                                    />
                                    <button
                                      type="button"
                                      onPointerDown={(e) => e.stopPropagation()}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setEditingNutritionInline(false);
                                      }}
                                      className="font-sans text-[8px] font-semibold text-blue-600 hover:underline"
                                    >
                                      Done
                                    </button>
                                  </>
                                ) : (
                                  <span>{n.servingSize}</span>
                                )}
                              </div>
                            </div>
                            {layer.format === "Column" ? (
                              <div className="mt-1.5 grid grid-cols-2 gap-x-3 gap-y-1 text-[8px] text-slate-800">
                                {nutritionRows.map((row) => (
                                  <div
                                    key={row.label}
                                    className="flex items-center justify-between gap-1 border-b border-slate-100 pb-0.5"
                                  >
                                    <span
                                      className={cn(
                                        "truncate",
                                        row.bold
                                          ? "font-semibold text-slate-900"
                                          : "text-slate-600"
                                      )}
                                    >
                                      {row.label}
                                    </span>
                                    <span className="shrink-0 font-mono">
                                      {editingNutritionInline ? (
                                        <input
                                          type="text"
                                          value={n[row.valKey]}
                                          onPointerDown={(e) =>
                                            e.stopPropagation()
                                          }
                                          onChange={(e) =>
                                            setNutritionData((prev) => ({
                                              ...prev,
                                              [row.valKey]: e.target.value,
                                            }))
                                          }
                                          onKeyDown={(e) => {
                                            if (
                                              e.key === "Enter" ||
                                              e.key === "Escape"
                                            ) {
                                              setEditingNutritionInline(false);
                                            }
                                          }}
                                          className="w-12 rounded border border-blue-400 bg-white px-1 py-0.5 text-right text-[8px] text-slate-900 focus:outline-none"
                                        />
                                      ) : (
                                        <>
                                          {n[row.valKey]}
                                          {row.rdaKey &&
                                            n[row.rdaKey] &&
                                            n[row.rdaKey] !== "—" && (
                                              <span className="ml-1 text-[7px] text-slate-500">
                                                ({n[row.rdaKey]})
                                              </span>
                                            )}
                                        </>
                                      )}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <table className="mt-1 w-full border-collapse text-[8px]">
                                <thead>
                                  <tr className="border-b border-slate-200 text-slate-600">
                                    <th className="py-0.5 text-left font-semibold">
                                      Nutrients
                                    </th>
                                    <th className="py-0.5 text-right font-semibold">
                                      Per 100 g
                                    </th>
                                    <th className="py-0.5 text-right font-semibold">
                                      % RDA*
                                    </th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 text-slate-800">
                                  {nutritionRows.map((row) => (
                                    <tr key={row.label}>
                                      <td
                                        className={cn(
                                          "py-0.5",
                                          row.bold && "font-semibold",
                                          row.indent && "pl-2 text-slate-600"
                                        )}
                                      >
                                        {row.label}
                                      </td>
                                      <td className="py-0.5 text-right font-mono">
                                        {editingNutritionInline ? (
                                          <input
                                            type="text"
                                            value={n[row.valKey]}
                                            onPointerDown={(e) =>
                                              e.stopPropagation()
                                            }
                                            onChange={(e) =>
                                              setNutritionData((prev) => ({
                                                ...prev,
                                                [row.valKey]: e.target.value,
                                              }))
                                            }
                                            onKeyDown={(e) => {
                                              if (
                                                e.key === "Enter" ||
                                                e.key === "Escape"
                                              ) {
                                                setEditingNutritionInline(
                                                  false
                                                );
                                              }
                                            }}
                                            className="w-14 rounded border border-blue-400 bg-white px-1 py-0.5 text-right text-[8px] text-slate-900 focus:outline-none"
                                          />
                                        ) : (
                                          n[row.valKey]
                                        )}
                                      </td>
                                      <td className="py-0.5 text-right font-mono">
                                        {editingNutritionInline && row.rdaKey ? (
                                          <input
                                            type="text"
                                            value={n[row.rdaKey]}
                                            onPointerDown={(e) =>
                                              e.stopPropagation()
                                            }
                                            onChange={(e) =>
                                              setNutritionData((prev) => ({
                                                ...prev,
                                                [row.rdaKey!]: e.target.value,
                                              }))
                                            }
                                            onKeyDown={(e) => {
                                              if (
                                                e.key === "Enter" ||
                                                e.key === "Escape"
                                              ) {
                                                setEditingNutritionInline(
                                                  false
                                                );
                                              }
                                            }}
                                            className="w-10 rounded border border-blue-400 bg-white px-1 py-0.5 text-right text-[8px] text-slate-900 focus:outline-none"
                                          />
                                        ) : row.rdaKey ? (
                                          n[row.rdaKey]
                                        ) : (
                                          "—"
                                        )}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            )}
                            <div className="mt-1 border-t border-slate-200 pt-1 text-[7px] text-slate-500">
                              *Per serve % RDA based on 2000 kcal adult diet
                              (FSSAI / ICMR-NIN).
                            </div>
                          </div>
                        );
                      }

                      return (
                        <button
                          key={layer.id}
                          type="button"
                          onClick={() => setSelectedLayerId(layer.id)}
                          className={cn(
                            "mt-2 block w-full rounded-[3px] px-1 py-0.5 text-left font-mono text-[9.5px] text-slate-800 transition-all",
                            !layer.visible && "opacity-25",
                            isSelected(layer.id) && selectionRing
                          )}
                        >
                          {(() => {
                            const clean = stripBraces(layer.sourceVariable);
                            if (!clean || clean.startsWith("custom.")) {
                              return layer.fallbackText;
                            }
                            return clean;
                          })()}
                        </button>
                      );
                    })}

                  {/* Row 5: FSSAI & Barcode */}
                  <div className="mt-3.5 flex items-end justify-between gap-2 border-t border-slate-100 pt-2.5">
                    <div>
                      <div className="text-[9px] font-medium text-slate-500">
                        FSSAI Lic. No.
                      </div>
                      <div className="mt-0.5 font-mono text-[9.5px] font-medium text-slate-800">
                        {previewSample
                          ? STUDIO_SAMPLE_DATA.fssai
                          : "{{organization.fssai}}"}
                      </div>
                    </div>

                    {hasLayer("ean13-barcode") && (
                      <button
                        type="button"
                        onPointerDown={(e) =>
                          handleLayerPointerDown("ean13-barcode", e)
                        }
                        onPointerMove={handleLayerPointerMove}
                        onPointerUp={handleLayerPointerUp}
                        style={getLayerStyle("ean13-barcode")}
                        className={cn(
                          "cursor-grab rounded-[3px] p-1 transition-colors select-none active:cursor-grabbing",
                          !isVisible("ean13-barcode") && "opacity-25",
                          isSelected("ean13-barcode") && selectionRing
                        )}
                      >
                        {renderResizeHandles("ean13-barcode")}
                        <Ean13Barcode
                          code={STUDIO_SAMPLE_DATA.barcode}
                          fluid
                        />
                        {!previewSample && (
                          <div className="-mt-0.5 bg-white font-mono text-[9px] text-slate-700">
                            {"{{product.barcode}}"}
                          </div>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </main>

          {/* Right Inspector Panel */}
          <aside className="hidden w-[276px] shrink-0 flex-col overflow-y-auto border-l border-slate-200 bg-white p-4 xl:flex">
            {/* Layer Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <div className="text-[13.5px] font-bold text-slate-900">
                  {selectedLayer.name}
                </div>
                <div className="text-[11px] font-medium text-slate-400">
                  {selectedLayer.typeLabel}
                </div>
              </div>
              <button
                type="button"
                onClick={() => deleteLayer(selectedLayer.id)}
                className="inline-flex h-7.5 items-center gap-1 rounded-[6px] border border-rose-200 bg-white px-2 text-[11.5px] font-semibold text-rose-600 transition-colors hover:bg-rose-50"
                title="Delete selected layer"
              >
                <Trash2 className="size-3" />
                <span>Delete</span>
              </button>
            </div>

            {/* Transform */}
            <div className="border-b border-slate-100 py-4">
              <h3 className="text-[12px] font-semibold text-slate-800">
                Transform
              </h3>
              <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] text-slate-500">
                    X ({unit})
                  </label>
                  <input
                    type="text"
                    value={selectedLayer.x}
                    onChange={(e) => updateSelectedLayer({ x: e.target.value })}
                    className="mt-1 h-8.5 w-full rounded-[7px] border border-slate-200 bg-white px-2.5 font-mono text-[12px] text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500">
                    Y ({unit})
                  </label>
                  <input
                    type="text"
                    value={selectedLayer.y}
                    onChange={(e) => updateSelectedLayer({ y: e.target.value })}
                    className="mt-1 h-8.5 w-full rounded-[7px] border border-slate-200 bg-white px-2.5 font-mono text-[12px] text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500">
                    Width ({unit})
                  </label>
                  <input
                    type="text"
                    value={selectedLayer.width}
                    onChange={(e) =>
                      updateSelectedLayer({ width: e.target.value })
                    }
                    className="mt-1 h-8.5 w-full rounded-[7px] border border-slate-200 bg-white px-2.5 font-mono text-[12px] text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500">
                    Rotation
                  </label>
                  <input
                    type="text"
                    value={selectedLayer.rotation}
                    onChange={(e) =>
                      updateSelectedLayer({ rotation: e.target.value })
                    }
                    className="mt-1 h-8.5 w-full rounded-[7px] border border-slate-200 bg-white px-2.5 font-mono text-[12px] text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Data Binding */}
            <div className="border-b border-slate-100 py-4">
              <h3 className="text-[12px] font-semibold text-slate-800">
                Data Binding
              </h3>

              <div className="mt-2.5 space-y-2.5">
                <div>
                  <label className="block text-[11px] text-slate-500">
                    Source Variable
                  </label>
                  <input
                    type="text"
                    value={selectedLayer.sourceVariable}
                    onChange={(e) =>
                      updateSelectedLayer({ sourceVariable: e.target.value })
                    }
                    className="mt-1 h-8.5 w-full rounded-[7px] border border-blue-200 bg-[#EFF6FF] px-2.5 font-mono text-[12px] text-blue-800 focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] text-slate-500">
                    Fallback Text
                  </label>
                  <input
                    type="text"
                    value={selectedLayer.fallbackText}
                    onChange={(e) =>
                      updateSelectedLayer({ fallbackText: e.target.value })
                    }
                    className="mt-1 h-8.5 w-full rounded-[7px] border border-slate-200 bg-white px-2.5 font-mono text-[12px] text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] text-slate-500">
                    Format
                  </label>
                  <div className="relative mt-1">
                    <select
                      value={selectedLayer.format}
                      onChange={(e) =>
                        updateSelectedLayer({ format: e.target.value })
                      }
                      className="h-8.5 w-full appearance-none rounded-[7px] border border-slate-200 bg-white pr-8 pl-2.5 text-[12px] font-medium text-slate-800 focus:border-blue-500 focus:outline-none"
                    >
                      <option value="Currency (₹ 0.00)">
                        Currency (₹ 0.00)
                      </option>
                      <option value="Plain Text">Plain Text</option>
                      <option value="Date (DD MMM YYYY)">
                        Date (DD MMM YYYY)
                      </option>
                      <option value="FSSAI Symbol">FSSAI Symbol</option>
                      <option value="EAN-13">EAN-13</option>
                    </select>
                    <ChevronDown className="pointer-events-none absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2 text-slate-500" />
                  </div>
                </div>
              </div>
            </div>

            {/* Dietary Type (when FSSAI Veg Mark is selected) */}
            {selectedLayer.id === "fssai-veg-mark" && (
              <div className="border-b border-slate-100 py-4">
                <h3 className="text-[12px] font-semibold text-slate-800">
                  Dietary Mark Color
                </h3>
                <div className="mt-2.5 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      updateSelectedLayer({ fallbackText: "VEG" })
                    }
                    className={cn(
                      "flex h-9 items-center justify-center gap-2 rounded-[8px] border text-[12px] font-semibold transition-colors",
                      selectedLayer.fallbackText.toUpperCase() !== "NON-VEG"
                        ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    )}
                  >
                    <span className="flex size-3.5 items-center justify-center rounded-[2px] border border-emerald-700 bg-white">
                      <span className="size-1.5 rounded-full bg-emerald-700" />
                    </span>
                    <span>Veg</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateSelectedLayer({ fallbackText: "NON-VEG" })
                    }
                    className={cn(
                      "flex h-9 items-center justify-center gap-2 rounded-[8px] border text-[12px] font-semibold transition-colors",
                      selectedLayer.fallbackText.toUpperCase() === "NON-VEG"
                        ? "border-red-600 bg-red-50 text-red-700"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    )}
                  >
                    <span className="flex size-3.5 items-center justify-center rounded-[2px] border border-red-600 bg-white">
                      <span className="size-1.5 rounded-full bg-red-600" />
                    </span>
                    <span>Non-Veg</span>
                  </button>
                </div>
              </div>
            )}

            {/* Batch Fields (when Batch & Dates is selected) */}
            {selectedLayer.id === "batch-dates" && (
              <div className="border-b border-slate-100 py-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-[12px] font-semibold text-slate-800">
                    Batch Fields
                  </h3>
                  <button
                    type="button"
                    onClick={() => setEditingBatchInline((v) => !v)}
                    className="text-[11px] font-medium text-blue-600 hover:underline"
                  >
                    {editingBatchInline ? "Done editing" : "Edit on canvas"}
                  </button>
                </div>
                <div className="mt-2.5 space-y-2">
                  <div>
                    <label className="block text-[11px] text-slate-500">
                      Batch No.
                    </label>
                    <input
                      type="text"
                      value={batchFields.batchNo}
                      onChange={(e) =>
                        setBatchFields((prev) => ({
                          ...prev,
                          batchNo: e.target.value,
                        }))
                      }
                      className="mt-1 h-8 w-full rounded-[7px] border border-slate-200 bg-white px-2.5 font-mono text-[11.5px] text-slate-900 focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500">
                      Mfg. Date
                    </label>
                    <input
                      type="text"
                      value={batchFields.mfgDate}
                      onChange={(e) =>
                        setBatchFields((prev) => ({
                          ...prev,
                          mfgDate: e.target.value,
                        }))
                      }
                      className="mt-1 h-8 w-full rounded-[7px] border border-slate-200 bg-white px-2.5 font-mono text-[11.5px] text-slate-900 focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500">
                      Use By
                    </label>
                    <input
                      type="text"
                      value={batchFields.useBy}
                      onChange={(e) =>
                        setBatchFields((prev) => ({
                          ...prev,
                          useBy: e.target.value,
                        }))
                      }
                      className="mt-1 h-8 w-full rounded-[7px] border border-slate-200 bg-white px-2.5 font-mono text-[11.5px] text-slate-900 focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Nutrition Values (when Nutrition Facts is selected) */}
            {selectedLayer.kind === "nutrition" && (
              <div className="border-b border-slate-100 py-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-[12px] font-semibold text-slate-800">
                    Nutrition Values
                  </h3>
                  <button
                    type="button"
                    onClick={() => setEditingNutritionInline((v) => !v)}
                    className="text-[11px] font-medium text-blue-600 hover:underline"
                  >
                    {editingNutritionInline ? "Done editing" : "Edit on canvas"}
                  </button>
                </div>
                <div className="mt-2.5 space-y-2">
                  <div>
                    <label className="block text-[11px] text-slate-500">
                      Layout Type
                    </label>
                    <div className="mt-1 grid grid-cols-2 gap-1 rounded-[7px] border border-slate-200 bg-slate-50 p-0.5">
                      {(["Table", "Column"] as const).map((mode) => {
                        const active =
                          (selectedLayer.format === "Column"
                            ? "Column"
                            : "Table") === mode;
                        return (
                          <button
                            key={mode}
                            type="button"
                            onClick={() =>
                              updateSelectedLayer({ format: mode })
                            }
                            className={cn(
                              "h-7 rounded-[5px] text-[11.5px] font-medium transition-colors",
                              active
                                ? "bg-white text-[#0F294A] shadow-2xs"
                                : "text-slate-600 hover:text-slate-900"
                            )}
                          >
                            {mode} Type
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500">
                      Serving Size
                    </label>
                    <input
                      type="text"
                      value={nutritionData.servingSize}
                      onChange={(e) =>
                        setNutritionData((prev) => ({
                          ...prev,
                          servingSize: e.target.value,
                        }))
                      }
                      className="mt-1 h-8 w-full rounded-[7px] border border-slate-200 bg-white px-2.5 font-mono text-[11.5px] text-slate-900 focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                  {(
                    [
                      { label: "Energy", key: "energy" },
                      { label: "Protein", key: "protein" },
                      { label: "Carbohydrate", key: "carbs" },
                      { label: "Total Sugars", key: "totalSugars" },
                      { label: "Added Sugars", key: "addedSugars" },
                      { label: "Total Fat", key: "totalFat" },
                      { label: "Saturated Fat", key: "satFat" },
                      { label: "Sodium", key: "sodium" },
                    ] as {
                      label: string;
                      key: keyof typeof nutritionData;
                    }[]
                  ).map((item) => (
                    <div
                      key={item.key}
                      className="flex items-center justify-between gap-2"
                    >
                      <span className="text-[11px] text-slate-600">
                        {item.label}
                      </span>
                      <input
                        type="text"
                        value={nutritionData[item.key]}
                        onChange={(e) =>
                          setNutritionData((prev) => ({
                            ...prev,
                            [item.key]: e.target.value,
                          }))
                        }
                        className="h-7.5 w-24 rounded-[6px] border border-slate-200 bg-white px-2 text-right font-mono text-[11px] text-slate-900 focus:border-blue-500 focus:outline-none"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Typography */}
            <div className="py-4">
              <h3 className="text-[12px] font-semibold text-slate-800">
                Typography
              </h3>

              <div className="mt-2.5 space-y-2.5">
                <div className="relative">
                  <select
                    value={selectedLayer.fontFamily}
                    onChange={(e) =>
                      updateSelectedLayer({ fontFamily: e.target.value })
                    }
                    className="h-8.5 w-full appearance-none rounded-[7px] border border-slate-200 bg-white pr-8 pl-2.5 text-[12px] font-medium text-slate-800 focus:border-blue-500 focus:outline-none"
                  >
                    <option value="Instrument Sans">Instrument Sans</option>
                    <option value="Inter">Inter</option>
                    <option value="Geist Mono">Geist Mono</option>
                  </select>
                  <ChevronDown className="pointer-events-none absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2 text-slate-500" />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={selectedLayer.fontSize}
                    onChange={(e) =>
                      updateSelectedLayer({ fontSize: e.target.value })
                    }
                    className="h-8.5 w-full rounded-[7px] border border-slate-200 bg-white px-2.5 font-mono text-[12px] text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                  <div className="relative">
                    <select
                      value={selectedLayer.fontWeight}
                      onChange={(e) =>
                        updateSelectedLayer({ fontWeight: e.target.value })
                      }
                      className="h-8.5 w-full appearance-none rounded-[7px] border border-slate-200 bg-white pr-7 pl-2.5 text-[12px] font-medium text-slate-800 focus:border-blue-500 focus:outline-none"
                    >
                      <option value="Regular">Regular</option>
                      <option value="Medium">Medium</option>
                      <option value="Semibold">Semibold</option>
                      <option value="Bold">Bold</option>
                    </select>
                    <ChevronDown className="pointer-events-none absolute top-1/2 right-2 size-3.5 -translate-y-1/2 text-slate-500" />
                  </div>
                </div>

                {/* Alignment Buttons */}
                <div className="grid grid-cols-3 gap-1.5 pt-0.5">
                  {(
                    [
                      { value: "left", icon: AlignLeft },
                      { value: "center", icon: AlignCenter },
                      { value: "right", icon: AlignRight },
                    ] as { value: TextAlign; icon: React.ComponentType<{ className?: string }> }[]
                  ).map((item) => {
                    const Icon = item.icon;
                    const active = selectedLayer.align === item.value;
                    return (
                      <button
                        key={item.value}
                        type="button"
                        onClick={() => updateSelectedLayer({ align: item.value })}
                        className={cn(
                          "flex h-8 items-center justify-center rounded-[7px] border transition-colors",
                          active
                            ? "border-blue-400 bg-[#EFF6FF] text-[#1D4ED8]"
                            : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                        )}
                        aria-label={`Align ${item.value}`}
                      >
                        <Icon className="size-3.5" />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* Save Template Modal */}
      {saveModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-[12px] border border-slate-200 bg-white p-5 shadow-lg">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-[15px] font-bold text-slate-900">
                Save &amp; Publish Template
              </h2>
              <button
                type="button"
                onClick={() => setSaveModalOpen(false)}
                className="rounded-[6px] p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close modal"
              >
                <X className="size-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmSaveTemplate} className="mt-4 space-y-3">
              <div>
                <label className="block text-[12px] font-medium text-slate-700">
                  Template Name
                </label>
                <input
                  type="text"
                  required
                  value={templateName}
                  onChange={(e) => setTemplateName(e.target.value)}
                  className="mt-1 h-9 w-full rounded-[8px] border border-slate-200 px-3 text-[13px] focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] font-medium text-slate-700">
                    Version
                  </label>
                  <input
                    type="text"
                    value={templateVersion}
                    onChange={(e) => setTemplateVersion(e.target.value)}
                    className="mt-1 h-9 w-full rounded-[8px] border border-slate-200 px-3 font-mono text-[12.5px] focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-slate-700">
                    Layers Included
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={`${layers.length} layers (${canvasSize.widthMm}×${canvasSize.heightMm} mm)`}
                    className="mt-1 h-9 w-full rounded-[8px] border border-slate-200 bg-slate-50 px-3 text-[12.5px] text-slate-600 focus:outline-none"
                  />
                </div>
              </div>

              <label className="flex cursor-pointer items-center gap-2 pt-1 text-[12.5px] text-slate-700">
                <input
                  type="checkbox"
                  checked={saveAsNew}
                  onChange={(e) => setSaveAsNew(e.target.checked)}
                  className="size-4 rounded border-slate-300 text-[#0F294A]"
                />
                <span>Save as a new template in Quick Print dropdown</span>
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSaveModalOpen(false)}
                  className="h-9 rounded-[8px] border border-slate-200 px-4 text-[12.5px] font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-9 rounded-[8px] bg-[#0F294A] px-4 text-[12.5px] font-semibold text-white hover:bg-[#163863]"
                >
                  Save &amp; Publish
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
