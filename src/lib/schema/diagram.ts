import { z } from "zod";

// Label data schema
export const labelDataSchema = z.object({
  text: z.string(),
  fontSize: z.number().optional(),
  offsetX: z.number().optional(),
  offsetY: z.number().optional(),
});

// Node style schema
export const nodeStyleSchema = z.object({
  fill: z.string().optional(),
  stroke: z.string().optional(),
  strokeWidth: z.number().optional(),
  opacity: z.number().optional(),

  fontSize: z.number().optional(),
  fontFamily: z.string().optional(),
  fontStyle: z.enum(["normal", "bold", "italic", "bold italic"]).optional(),
  textAlign: z.enum(["left", "center", "right"]).optional(),
  verticalAlign: z.enum(["top", "middle", "bottom"]).optional(),
  fillText: z.string().optional(),

  cornerRadius: z.number().optional(),
});

// Port schema
export const portSchema = z.object({
  id: z.string().optional(),
  x: z.number(),
  y: z.number(),
  type: z.enum(["in", "out", "both"]).optional(),
});

// Properties schema (dynamic)
export const propertiesSchema = z.record(z.string(), z.any()).optional();

// Main DiagramNode schema
export const diagramNodeSchema = z.object({
  id: z.string().optional(),
  diagram: z.string().optional(),
  type: z.enum([
    "area",
    "zone",
    "rect",
    "tank",
    "water-pump",
    "pipe",
    "meter",
    "sprinkler",
    "isolation-valve",
    "control-valve",
    "motor",
    "circle",
    "ellipse",
    "capsule",
    "cylinder",
    "text",
    "custom",
    "tee",
    "cross",
    "level-transmitter",
    "soil-moisture-sensor",
  ]),
  x: z.number(),
  y: z.number(),
  width: z.number().optional(),
  height: z.number().optional(),

  rotation: z.number().optional(),
  scaleX: z.number().optional(),
  scaleY: z.number().optional(),
  offsetX: z.number().optional(),
  offsetY: z.number().optional(),

  label: z.array(labelDataSchema).optional(),
  text: z.string().optional(),
  fontSize: z.number().optional(),

  fill: z.string().optional(),
  stroke: z.string().optional(),
  strokeWidth: z.number().optional(),
  opacity: z.number().optional(),

  draggable: z.boolean().optional(),
  locked: z.boolean().optional(),
  selectable: z.boolean().optional(),
  visible: z.boolean().optional(),
  resizable: z.boolean().optional(),
  ports: z.array(portSchema).optional(),

  style: nodeStyleSchema.optional(),
  properties: propertiesSchema,
  data: z.record(z.string(), z.any()).optional(),
  zIndex: z.number().optional(),
  connectable: z.boolean().optional(),
  groupId: z.string().optional(),
});
