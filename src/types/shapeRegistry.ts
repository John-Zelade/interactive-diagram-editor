import type { DiagramNode } from "@/types/diagramTypes";

export interface ShapeVariant {
  label: string;
  arcAngle?: number; // if defined to renders as Arc
  rotation?: number;
  innerRadius?: number; // for donut
}

export const SHAPE_VARIANTS: Record<string, ShapeVariant> = {
  full: { label: "Full" },
  "half-right": { label: "Half Right", arcAngle: 180, rotation: -90 },
  "half-left": { label: "Half Left", arcAngle: 180, rotation: 90 },
  "half-top": { label: "Half Top", arcAngle: 180, rotation: 180 },
  "half-bottom": { label: "Half Bottom", arcAngle: 180, rotation: 0 },
  "quarter-tl": { label: "Quarter TL", arcAngle: 90, rotation: 180 },
  "quarter-tr": { label: "Quarter TR", arcAngle: 90, rotation: -90 },
  "quarter-bl": { label: "Quarter BL", arcAngle: 90, rotation: 90 },
  "quarter-br": { label: "Quarter BR", arcAngle: 90, rotation: 0 },
  donut: { label: "Donut", arcAngle: 360, innerRadius: 0.5 },
  "half-donut-right": {
    label: "½ Donut R",
    arcAngle: 180,
    rotation: -90,
    innerRadius: 0.5,
  },
  "half-donut-left": {
    label: "½ Donut L",
    arcAngle: 180,
    rotation: 90,
    innerRadius: 0.5,
  },
  "half-donut-top": {
    label: "½ Donut T",
    arcAngle: 180,
    rotation: 180,
    innerRadius: 0.5,
  },
  "half-donut-bottom": {
    label: "½ Donut B",
    arcAngle: 180,
    rotation: 0,
    innerRadius: 0.5,
  },
};

// Maps node type to which variant keys it supports
export const NODE_VARIANTS: Partial<Record<DiagramNode["type"], string[]>> = {
  circle: [
    "full",
    "half-right",
    "half-left",
    "half-top",
    "half-bottom",
    "quarter-tl",
    "quarter-tr",
    "quarter-bl",
    "quarter-br",
    "donut",
    "half-donut-right",
    "half-donut-left",
    "half-donut-top",
    "half-donut-bottom",
  ],
  ellipse: ["full", "half-right", "half-left", "half-top", "half-bottom"],
};
