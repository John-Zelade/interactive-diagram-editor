import { useEffect, useMemo, useRef, useState } from "react";
import { TabsContent } from "@/components/ui/tabs";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Button } from "../ui/button";
import {
  ChevronDown,
  ChevronsDown,
  ChevronsUp,
  ChevronUp,
  Upload,
  X,
} from "lucide-react";
import { ScrollArea } from "../ui/scroll-area";
import type {
  AnimationStyle,
  DiagramBackground,
  DiagramData,
  DiagramLink,
  DiagramNode,
  LinkStyle,
  Style,
} from "@/types/diagramTypes";
import { debounce, getBg } from "@/lib/helper";
import { Tooltip, TooltipContent, TooltipTrigger } from "../ui/tooltip";
import {
  bringForward,
  bringLinkForward,
  bringLinkToFront,
  bringToFront,
  sendBackward,
  sendLinkBackward,
  sendLinkToBack,
  sendToBack,
} from "@/lib/helper/zIndexHelpers";
import { NODE_VARIANTS, SHAPE_VARIANTS } from "@/types/shapeRegistry";

function VariantPreviewIcon({
  variantKey,
  isActive,
}: {
  variantKey: string;
  isActive: boolean;
}) {
  const color = isActive ? "#3b82f6" : "currentColor";
  const size = 18;
  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2 - 1;

  const variant = SHAPE_VARIANTS[variantKey];

  // Full circle
  if (!variant?.arcAngle) {
    return (
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={cx} cy={cy} r={r} fill={color} opacity={0.85} />
      </svg>
    );
  }

  // Arc-based — build SVG arc path manually
  const { arcAngle, rotation = 0, innerRadius = 0 } = variant;
  const outerR = r;
  const innerR = innerRadius * outerR;
  const startRad = (rotation * Math.PI) / 180;
  const endRad = startRad + (arcAngle * Math.PI) / 180;

  const x1o = cx + outerR * Math.cos(startRad);
  const y1o = cy + outerR * Math.sin(startRad);
  const x2o = cx + outerR * Math.cos(endRad);
  const y2o = cy + outerR * Math.sin(endRad);

  const largeArc = arcAngle > 180 ? 1 : 0;

  let path: string;

  if (innerR === 0) {
    // Pie / wedge
    path = [
      `M ${cx} ${cy}`,
      `L ${x1o} ${y1o}`,
      `A ${outerR} ${outerR} 0 ${largeArc} 1 ${x2o} ${y2o}`,
      "Z",
    ].join(" ");
  } else {
    // Donut arc
    const x1i = cx + innerR * Math.cos(endRad);
    const y1i = cy + innerR * Math.sin(endRad);
    const x2i = cx + innerR * Math.cos(startRad);
    const y2i = cy + innerR * Math.sin(startRad);

    path = [
      `M ${x1o} ${y1o}`,
      `A ${outerR} ${outerR} 0 ${largeArc} 1 ${x2o} ${y2o}`,
      `L ${x1i} ${y1i}`,
      `A ${innerR} ${innerR} 0 ${largeArc} 0 ${x2i} ${y2i}`,
      "Z",
    ].join(" ");
  }

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <path d={path} fill={color} opacity={0.85} />
    </svg>
  );
}

interface NodeStyleEditorProps {
  node: DiagramNode | null;
  style: Style | LinkStyle;
  isConnector: boolean;
  backgrounds?: DiagramBackground[];
  onChange: (style: Style) => void;
  onBackgroundsChange?: (backgrounds: DiagramBackground[]) => void;
  diagram?: DiagramData;
  onSave?: (data: DiagramData, isDragEnd?: boolean, force?: boolean) => void;
  selectedLink?: DiagramLink | null;
  onVariantChange?: (variant: string) => void;
}

const ANIMATION_TYPES = ["flow", "blink", "rotate", "pulse"] as const;

export function NodeStyleEditor({
  node,
  style,
  isConnector,
  backgrounds,
  onChange,
  onBackgroundsChange,
  diagram,
  onSave,
  selectedLink,
  onVariantChange,
}: NodeStyleEditorProps) {
  const [isPropOpen, setIsPropOpen] = useState(false);
  const [localStyle, setLocalStyle] = useState<Style | LinkStyle>(style);
  const [localBackgrounds, setLocalBackgrounds] = useState<DiagramBackground[]>(
    backgrounds ?? [],
  );

  const propertyValue = isConnector && selectedLink ? selectedLink : node;

  //node layering
  const currentZ = node ? (node.zIndex ?? 0) : null;
  const nodesAbove =
    diagram?.nodes.filter(
      (n) => n.id !== node?.id && (n.zIndex ?? 0) >= (currentZ ?? 0),
    ) ?? [];
  const nodesBelow =
    diagram?.nodes.filter(
      (n) => n.id !== node?.id && (n.zIndex ?? 0) <= (currentZ ?? 0),
    ) ?? [];

  const isOnTop = nodesAbove.length === 0;
  const isOnBottom = nodesBelow.length === 0;

  const fileInputRef = useRef<HTMLInputElement>(null);

  //link layering
  const currentLinkZ = selectedLink ? (selectedLink.zIndex ?? 0) : null;
  const linksAbove =
    diagram?.links.filter(
      (l) =>
        l.id !== selectedLink?.id && (l.zIndex ?? 0) >= (currentLinkZ ?? 0),
    ) ?? [];
  const linksBelow =
    diagram?.links.filter(
      (l) =>
        l.id !== selectedLink?.id && (l.zIndex ?? 0) <= (currentLinkZ ?? 0),
    ) ?? [];
  const isLinkOnTop = linksAbove.length === 0;
  const isLinkOnBottom = linksBelow.length === 0;

  // ── Sync localStyle whenever the selected node/diagram changes ──────────
  useEffect(() => {
    setLocalStyle(style);
  }, [node?.id, style]); // re-sync on node switch OR diagram-level style change
  // ── Sync localBackgrounds whenever the diagram changes ──────────
  useEffect(() => {
    setLocalBackgrounds(backgrounds ?? []);
  }, [backgrounds]);

  const debouncedOnChange = useMemo(
    () => debounce((updated: Style) => onChange(updated), 200),
    [onChange],
  );

  useEffect(() => {
    return () => debouncedOnChange.cancel();
  }, [debouncedOnChange]);

  const debouncedBackgroundChange = useMemo(
    () =>
      debounce((updated: DiagramBackground[]) => {
        onBackgroundsChange?.(updated);
      }, 200),
    [onBackgroundsChange],
  );

  useEffect(() => {
    return () => debouncedBackgroundChange.cancel();
  }, [debouncedBackgroundChange]);

  const handleChange = (key: keyof Style | keyof LinkStyle, value: any) => {
    const updated = { ...localStyle, [key]: value };
    setLocalStyle(updated);
    debouncedOnChange(updated);
  };

  // ── Animation helpers ────────────────────────────────────────────────────
  const handleAnimationChange = (
    key: keyof NonNullable<Style["animation"]>,
    value: any,
  ) => {
    const updated: Style = {
      ...localStyle,
      animation: {
        ...((localStyle as Style).animation ?? {}),
        [key]: value,
      },
    };
    setLocalStyle(updated);
    debouncedOnChange(updated);
  };

  const handleBgChange = (
    type: DiagramBackground["type"],
    patch: Partial<DiagramBackground>,
  ) => {
    const existing = localBackgrounds.find((b) => b.type === type);

    const next: DiagramBackground[] = existing
      ? localBackgrounds.map((b) => (b.type === type ? { ...b, ...patch } : b))
      : [...localBackgrounds, { type, enabled: true, ...patch }];

    setLocalBackgrounds(next);
    // Debounced parent update
    debouncedBackgroundChange(next);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) =>
      handleBgChange("image", {
        source: ev.target?.result as string,
        filename: file.name,
        enabled: true,
      });
    reader.readAsDataURL(file);
  };

  const imageBg = getBg(localBackgrounds, "image");
  const gridBg = getBg(localBackgrounds, "grid");

  const anim = (localStyle as Style).animation ?? {
    enabled: false,
    type: "flow",
    speed: 1,
  };

  return (
    <ScrollArea className="overflow-auto">
      <TabsContent value="Style" className="p-2 flex flex-col text-xs">
        {/* ── DIAGRAM-LEVEL: Canvas controls ─────────────────────────────── */}
        {!node && !isConnector && (
          <div className="flex flex-col gap-2">
            <span className="font-semibold text-xs uppercase tracking-wide text-muted-foreground">
              Canvas
            </span>

            {/* Background Image */}
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2">
                <label className="font-medium">Background Image</label>
                <label className="flex items-center gap-1 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={imageBg?.enabled ?? false}
                    onChange={(e) =>
                      handleBgChange("image", { enabled: e.target.checked })
                    }
                  />
                </label>
              </div>
              {imageBg?.enabled && (
                <div className="flex items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleImageUpload}
                  />
                  {!imageBg?.source && (
                    <div className="flex w-full">
                      <button
                        onClick={() => fileInputRef.current?.click()}
                        className="flex w-full justify-center items-center gap-1 px-2 py-1 border rounded-xs hover:bg-muted/20"
                      >
                        <Upload className="h-3 w-3" />
                        {imageBg?.source ? "Replace" : "Upload"}
                      </button>
                    </div>
                  )}

                  {imageBg?.source && (
                    <div className="flex w-full justify-between items-center gap-2">
                      {/* filename badge */}
                      {imageBg.filename && (
                        <span
                          title={imageBg.filename}
                          className="text-muted-foreground max-w-[160px] truncate border rounded-xs px-2 py-0.5 bg-muted/20 text-xs"
                        >
                          {imageBg.filename}
                        </span>
                      )}
                      <div className="flex gap-2">
                        <button
                          onClick={() => fileInputRef.current?.click()}
                          className="cursor-pointer flex items-center gap-1 px-2 py-1 border rounded-xs hover:bg-muted"
                        >
                          <Upload className="h-3 w-3" />
                        </button>

                        <button
                          onClick={() =>
                            handleBgChange("image", {
                              source: undefined,
                              enabled: false,
                            })
                          }
                          className="cursor-pointer flex items-center gap-1 px-2 py-1 border rounded-xs hover:bg-destructive/10 text-destructive"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
              {imageBg?.source && (
                <div className="flex flex-col gap-2 mt-1">
                  {/* Opacity */}
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-muted-foreground">Opacity</span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={Math.round((imageBg?.opacity ?? 1) * 100)}
                      onChange={(e) =>
                        handleBgChange("image", {
                          opacity: Number(e.target.value) / 100,
                        })
                      }
                      className="flex-1 accent-gray-500"
                    />
                    <span>{Math.round((imageBg?.opacity ?? 1) * 100)}%</span>
                  </div>

                  {/* Width & Height */}
                  <div className="grid grid-cols-2 gap-2">
                    <div className="flex flex-col gap-1">
                      <label className="text-muted-foreground">
                        Width (px)
                      </label>
                      <input
                        type="number"
                        min={1}
                        placeholder="Auto"
                        value={imageBg?.width ?? ""}
                        onChange={(e) =>
                          handleBgChange("image", {
                            width: e.target.value
                              ? Number(e.target.value)
                              : undefined,
                          })
                        }
                        className="w-full border rounded-xs px-1 py-0.5"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-muted-foreground">
                        Height (px)
                      </label>
                      <input
                        type="number"
                        min={1}
                        placeholder="Auto"
                        value={imageBg?.height ?? ""}
                        onChange={(e) =>
                          handleBgChange("image", {
                            height: e.target.value
                              ? Number(e.target.value)
                              : undefined,
                          })
                        }
                        className="w-full border rounded-xs px-1 py-0.5"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Grid */}
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2">
                <label className="font-medium">Grid</label>
                <label className="flex items-center gap-1 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={gridBg?.enabled ?? false}
                    onChange={(e) =>
                      handleBgChange("grid", { enabled: e.target.checked })
                    }
                  />
                </label>
              </div>
              {gridBg?.enabled && (
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={gridBg?.color ?? "#cccccc"}
                    onChange={(e) =>
                      handleBgChange("grid", { color: e.target.value })
                    }
                    className="w-16 h-8 border rounded-xs"
                    disabled={!gridBg?.enabled}
                  />
                  <input
                    type="number"
                    min={5}
                    max={200}
                    value={gridBg?.gridSize ?? 30}
                    onChange={(e) =>
                      handleBgChange("grid", {
                        gridSize: Number(e.target.value),
                      })
                    }
                    className="w-16 border rounded-xs px-1"
                    disabled={!gridBg?.enabled}
                  />
                  <span className="text-muted-foreground">px</span>
                </div>
              )}
            </div>

            <div className="border-t pt-1" />
          </div>
        )}

        {/* ── Fill & Stroke ──────────────────────────────────────────────── */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mb-3">
          {/* Fill */}
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <label className="font-medium">{`${node ? `Fill` : `Background Color`}`}</label>
              <input
                type="checkbox"
                checked={(localStyle as Style).fill !== "transparent"}
                onChange={(e) =>
                  handleChange(
                    "fill",
                    !e.target.checked ? "transparent" : "#ffffff",
                  )
                }
              />
            </div>

            {(localStyle as Style).fill !== "transparent" && (
              <input
                type="color"
                value={(localStyle as Style).fill ?? "#ffffff"}
                onChange={(e) => handleChange("fill", e.target.value)}
                className="w-16 h-8 border rounded-xs"
                disabled={(localStyle as Style).fill === "transparent"}
              />
            )}
          </div>

          {/* Stroke */}
          <div className="flex flex-col gap-1">
            <label className="font-medium">Stroke</label>
            <input
              type="color"
              value={localStyle.stroke ?? "#000000"}
              onChange={(e) => handleChange("stroke", e.target.value)}
              className="w-full h-8 border rounded-xs"
            />
          </div>

          {/* Stroke Width */}
          <div className="flex flex-col gap-1">
            <label className="font-medium">Stroke Width</label>
            <input
              type="number"
              min={0}
              value={localStyle.strokeWidth ?? 1}
              onChange={(e) =>
                handleChange("strokeWidth", Number(e.target.value))
              }
              className="w-full border rounded-xs px-1"
            />
          </div>

          {/* Opacity */}
          <div className="flex flex-col gap-1">
            <label className="font-medium">Opacity (%)</label>
            <input
              type="number"
              min={0}
              max={100}
              value={Math.round((localStyle.opacity ?? 1) * 100)}
              onChange={(e) =>
                handleChange("opacity", Number(e.target.value) / 100)
              }
              className="w-full border rounded-xs px-1"
            />
          </div>

          {/* Corner Radius */}
          <div className="flex flex-col gap-1">
            <label className="font-medium">Corner Radius</label>
            <input
              type="number"
              min={0}
              value={(localStyle as Style).cornerRadius ?? 0}
              onChange={(e) =>
                handleChange("cornerRadius", Number(e.target.value))
              }
              className="w-full border rounded-xs px-1"
            />
          </div>

          {/* Line Type */}
          <div className="flex flex-col ">
            <label className="font-medium mb-1">Line </label>
            {isConnector && selectedLink ? (
              <select
                className="border"
                value={(localStyle as LinkStyle).lineType ?? "solid"}
                onChange={(e) => handleChange("lineType", e.target.value)}
              >
                <option value="solid">Solid</option>
                <option value="dashed">Dashed</option>
                <option value="dotted">Dotted</option>
              </select>
            ) : (
              <>
                <select
                  className="border"
                  value={(localStyle as Style).strokeStyle ?? "solid"}
                  onChange={(e) => handleChange("strokeStyle", e.target.value)}
                >
                  <option value="solid">Solid</option>
                  <option value="dashed">Dashed</option>
                  <option value="dotted">Dotted</option>
                  <option value="long-dash">Long Dash</option>
                  <option value="dash-dot">Dash Dot</option>
                </select>
              </>
            )}
          </div>
        </div>
        {/* ── Arrange ─────────────────────────────────────────────────── */}
        {diagram && onSave && (node || (isConnector && selectedLink)) && (
          <div className="mb-3 border rounded-xs overflow-hidden">
            <div className="flex items-center justify-between px-2 py-1.5 bg-muted/40 border-b">
              <span className="font-semibold text-xs uppercase tracking-wide">
                Arrange
              </span>
              <span className="text-[10px] text-muted-foreground/60">
                z: {node ? currentZ : currentLinkZ}
              </span>
            </div>

            <div className="px-2 py-2">
              <label className="text-xs font-medium text-muted-foreground mb-1 block">
                Layer order
              </label>
              <div className="grid grid-cols-4 gap-1">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      className="h-7 cursor-pointer rounded-xs"
                      variant={"outline"}
                      disabled={node ? isOnTop : isLinkOnTop}
                      onClick={() => {
                        if (node?.id)
                          onSave(bringToFront(diagram, node.id), true);
                        else if (selectedLink?.id)
                          onSave(
                            bringLinkToFront(diagram, selectedLink.id),
                            true,
                          );
                      }}
                    >
                      <span className="text-[10px] leading-tight text-center">
                        Front
                      </span>
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent side="bottom">
                    <p>Bring to Front</p>
                  </TooltipContent>
                </Tooltip>

                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      className="h-7 cursor-pointer rounded-xs"
                      variant={"outline"}
                      disabled={node ? isOnTop : isLinkOnTop}
                      onClick={() => {
                        if (node?.id)
                          onSave(bringForward(diagram, node.id), true);
                        else if (selectedLink?.id)
                          onSave(
                            bringLinkForward(diagram, selectedLink.id),
                            true,
                          );
                      }}
                    >
                      <span className="text-[10px] leading-tight text-center">
                        Forward
                      </span>
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent side="bottom">
                    <p>Bring Forward</p>
                  </TooltipContent>
                </Tooltip>

                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      className="h-7 cursor-pointer rounded-xs"
                      variant={"outline"}
                      disabled={node ? isOnBottom : isLinkOnBottom}
                      onClick={() => {
                        if (node?.id)
                          onSave(sendBackward(diagram, node.id), true);
                        else if (selectedLink?.id)
                          onSave(
                            sendLinkBackward(diagram, selectedLink.id),
                            true,
                          );
                      }}
                    >
                      <span className="text-[10px] leading-tight text-center">
                        Backward
                      </span>
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent side="bottom">
                    <p>Send Backward</p>
                  </TooltipContent>
                </Tooltip>

                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      className="h-7 cursor-pointer rounded-xs"
                      variant={"outline"}
                      disabled={node ? isOnBottom : isLinkOnBottom}
                      onClick={() => {
                        if (node?.id)
                          onSave(sendToBack(diagram, node.id), true);
                        else if (selectedLink?.id)
                          onSave(
                            sendLinkToBack(diagram, selectedLink.id),
                            true,
                          );
                      }}
                    >
                      <span className="text-[10px] leading-tight text-center">
                        Back
                      </span>
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent side="bottom">
                    <p>Send to Back</p>
                  </TooltipContent>
                </Tooltip>
              </div>
            </div>
          </div>
        )}

        {/* ── Shape Variant ─────────────────────────────────────────────── */}
        {node?.type && NODE_VARIANTS[node.type as DiagramNode["type"]] && (
          <div className="mb-3 border rounded-xs overflow-hidden">
            <div className="px-2 py-1.5 bg-muted/40 border-b">
              <span className="font-semibold text-xs uppercase tracking-wide">
                Shape Variant
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1 p-2">
              {NODE_VARIANTS[node.type as DiagramNode["type"]]!.map((key) => {
                const isActive = (node.variant ?? "full") === key;
                return (
                  <button
                    key={key}
                    title={SHAPE_VARIANTS[key].label}
                    onClick={() => onVariantChange?.(key)}
                    className={`flex flex-col items-center justify-center h-10 border rounded-xs 
              text-[9px] leading-tight text-center px-1 gap-0.5 transition-colors
              ${
                isActive
                  ? "border-blue-500 bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-300"
                  : "border-border hover:bg-muted/40 text-muted-foreground"
              }`}
                  >
                    {/* Mini SVG preview */}
                    <VariantPreviewIcon variantKey={key} isActive={isActive} />
                    <span className="truncate w-full text-center">
                      {SHAPE_VARIANTS[key].label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* ── Animation ─────────────────────────────────────────────────── */}
        <div className="mb-3 border rounded-xs overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between px-2 py-1.5 bg-muted/40 border-b">
            <span className="font-semibold text-xs uppercase tracking-wide">
              Animation
            </span>
            {/* Enable toggle */}
            <label className="flex items-center gap-1.5 cursor-pointer select-none">
              <span className="text-xs text-muted-foreground">
                {anim.enabled ? "On" : "Off"}
              </span>
              <div
                onClick={() => handleAnimationChange("enabled", !anim.enabled)}
                className={`relative w-8 h-4 rounded-full transition-colors cursor-pointer ${
                  anim.enabled ? "bg-primary" : "bg-muted-foreground/30"
                }`}
              >
                <span
                  className={`absolute top-0.5 h-3 w-3 rounded-full bg-white shadow transition-transform ${
                    anim.enabled ? "translate-x-4" : "translate-x-0.5"
                  }`}
                />
              </div>
            </label>
          </div>

          {/* Controls — only shown when enabled */}
          <div
            className={`grid grid-cols-2 gap-2 px-2 py-2 transition-all duration-200 ${
              anim.enabled ? "opacity-100" : "opacity-40 pointer-events-none"
            }`}
          >
            {/* Type */}
            <div className="flex flex-col gap-1">
              <label className="font-medium">Type</label>
              <select
                value={anim.type ?? "flow"}
                onChange={(e) =>
                  handleAnimationChange(
                    "type",
                    e.target.value as AnimationStyle["type"],
                  )
                }
                className="w-full border rounded-xs px-1 py-1 bg-background text-xs"
              >
                {ANIMATION_TYPES.map((t) => (
                  <option key={t} value={t} className="capitalize">
                    {t.charAt(0).toUpperCase() + t.slice(1)}
                  </option>
                ))}
              </select>
            </div>

            {/* Speed */}
            <div className="flex flex-col gap-1">
              <label className="font-medium">Speed ({anim.speed ?? 1}x)</label>
              <input
                type="range"
                min={0.1}
                max={10}
                step={0.1}
                value={anim.speed ?? 1}
                onChange={(e) =>
                  handleAnimationChange("speed", Number(e.target.value))
                }
                className="w-full accent-primary"
              />
            </div>
          </div>
        </div>

        {/* ── Properties Collapsible ──────────────────────────────────────── */}
        <div className="w-full">
          <Collapsible
            open={isPropOpen}
            onOpenChange={setIsPropOpen}
            className="flex flex-col"
          >
            <div
              className="flex items-center justify-between gap-4 px-2 border cursor-pointer
              bg-gray-100/80 dark:bg-gray-700/70 hover:bg-gray-200/90 dark:hover:bg-gray-600/80 transition-colors"
            >
              <CollapsibleTrigger asChild>
                <div className="grid grid-cols-12 gap-2 items-center w-full">
                  <div className="col-span-6 text-left border-r pr-2">
                    <span className="font-medium">Property</span>
                  </div>
                  <div className="col-span-6 flex justify-between items-center gap-2">
                    <span className="font-medium">Value</span>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 p-0 dark:hover:bg-transparent hover:bg-transparent cursor-pointer"
                    >
                      <ChevronDown />
                    </Button>
                  </div>
                </div>
              </CollapsibleTrigger>
            </div>

            <CollapsibleContent className="flex flex-col overflow-auto mb-12">
              {/* Node meta */}
              {propertyValue && (
                <div className="grid grid-cols-12 gap-2 items-center w-full px-2 border-l border-b border-r py-2 hover:bg-muted/10 cursor-pointer">
                  <div className="col-span-12">
                    <div className="gap-2 flex">
                      <span>ID:</span>
                      <span className="font-medium">{propertyValue.id}</span>
                    </div>
                  </div>
                  <div className="col-span-12">
                    <div className="gap-2 flex">
                      <span>Type:</span>
                      <span className="font-medium">{propertyValue.type}</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Dynamic style properties */}
              {(
                [
                  {
                    property: "Fill",
                    value: (localStyle as Style).fill ?? "—",
                  },
                  { property: "Stroke", value: localStyle.stroke ?? "—" },
                  {
                    property: "Stroke Width",
                    value: `${localStyle.strokeWidth ?? 1}px`,
                  },
                  {
                    property: "Opacity",
                    value: `${Math.round((localStyle.opacity ?? 1) * 100)}%`,
                  },
                  {
                    property: "Corner Radius",
                    value: `${(localStyle as Style).cornerRadius ?? 0}px`,
                  },
                  {
                    property: "Font Size",
                    value: `${(localStyle as Style).fontSize ?? "—"}px`,
                  },
                  {
                    property: "Font Family",
                    value: (localStyle as Style).fontFamily ?? "—",
                  },
                  {
                    property: "Font Style",
                    value: (localStyle as Style).fontStyle ?? "—",
                  },
                  {
                    property: "Text Align",
                    value: (localStyle as Style).textAlign ?? "—",
                  },
                  {
                    property: "Vertical Align",
                    value: (localStyle as Style).verticalAlign ?? "—",
                  },
                  {
                    property: "zIndex",
                    value: propertyValue?.zIndex
                      ? String(propertyValue?.zIndex)
                      : "—",
                  },
                  {
                    property: "Animation",
                    value: anim.enabled
                      ? `${anim?.type ?? "--"} @ ${anim?.speed ?? "--"}x`
                      : "Off",
                  },
                ] satisfies { property: string; value: string }[]
              ).map((item, index) => (
                <div
                  key={index}
                  className="grid grid-cols-12 gap-2 items-center w-full px-2 border-l border-b border-r py-2 hover:bg-muted/10 cursor-pointer"
                >
                  <div className="col-span-6 text-left border-r pr-2">
                    <span className="font-medium">{item.property}</span>
                  </div>
                  <div className="col-span-6 flex justify-between items-center gap-2 pl-2">
                    <span className="font-medium">{item.value}</span>
                  </div>
                </div>
              ))}
            </CollapsibleContent>
          </Collapsible>
        </div>
      </TabsContent>
    </ScrollArea>
  );
}
