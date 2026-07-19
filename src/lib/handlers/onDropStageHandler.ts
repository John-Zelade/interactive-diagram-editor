import type { DiagramData, DiagramLink, DiagramNode } from "@/types/diagramTypes";
import Konva from "konva";
import { DEFAULT_Z_INDEX } from "../constants";
import { createCrossPorts, createDefaultPorts, createTeePorts, createValvePorts, randomDigit } from "../helper";
import { getDefaultNodeStyle } from "../helper/selectionHelpers";
// Helper to cast ports once, reuse everywhere
type Port = NonNullable<DiagramNode["ports"]>[number];

function castPorts(ports: any[]): Port[] {
  return ports as Port[];
}

export function handleDrop(
  e: React.DragEvent<HTMLDivElement>,
  stageRef: React.RefObject<Konva.Stage | null>,
  diagram: DiagramData,
  onSave: (data: DiagramData, isDragEnd?: boolean) => void,
) {
  e.preventDefault();
  const stage = stageRef.current;
  if (!stage) return;

  const raw = e.dataTransfer.getData("diagram-element");
  if (!raw) return;

  const item = JSON.parse(raw);
  stage.setPointersPositions(e);
  const pos = stage.getRelativePointerPosition();
  const x = pos?.x ?? 0;
  const y = pos?.y ?? 0;

  if (item.key === "node") {
    onSave({
      ...diagram,
      nodes: [...diagram.nodes, buildNode(item.type, x, y)],
    });
  } else if (item.key === "link") {
    onSave({
      ...diagram,
      links: [...diagram.links, buildLink(item.type, x, y)],
    });
  }
}

function buildNode(rawType: string, x: number, y: number): DiagramNode {
  const type = rawType.toLowerCase() as DiagramNode["type"];

  if (type === "text") {
    return {
      id: `node-${Date.now()}`,
      type: "text",
      text: "Text",
      fontSize: 12,
      x,
      y,
      width: 120,
      height: 30,
      connectable: false,
      zIndex: DEFAULT_Z_INDEX[type] ?? 20,
    };
  }

  if (type === "tee" || type === "cross") {
    const size = 30;
    const ports =
      type === "tee" ? createTeePorts(size) : createCrossPorts(size);
    return {
      id: `node-${Date.now()}`,
      type,
      label: [{ text: `${type}-${randomDigit(4)}` }],
      x,
      y,
      width: size,
      height: size,
      resizable: false,
      ports: castPorts(ports),
      connectable: true,
      zIndex: DEFAULT_Z_INDEX[type] ?? 20,
    };
  }

  if (type === "control-valve" || type === "isolation-valve") {
    const size = 30;
    return {
      id: `node-${Date.now()}`,
      type,
      label: [{ text: `${type}-${randomDigit(4)}` }],
      x,
      y,
      width: size,
      height: size,
      resizable: false,
      ports: castPorts(createValvePorts(size)),
      connectable: true,
      zIndex: DEFAULT_Z_INDEX[type] ?? 20,
    };
  }

  if (type === "level-transmitter") {
    return {
      id: `node-${Date.now()}`,
      type,
      label: [{ text: `level-transmitter-${randomDigit(4)}` }],
      x,
      y,
      width: 30,
      height: 70,
      connectable: true,
      zIndex: DEFAULT_Z_INDEX[type] ?? 20,
    };
  }

  if (type === "polygon") {
    const size = 60;
    const cx = size / 2,
      cy = size / 2,
      r = size / 2 - 4;
    const polygonPoints = Array.from({ length: 5 }, (_, i) => {
      const angle = (i * 2 * Math.PI) / 5 - Math.PI / 2;
      return { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) };
    });
    return {
      id: `node-${Date.now()}`,
      type,
      label: [{ text: `polygon-${randomDigit(4)}` }],
      x,
      y,
      width: size,
      height: size,
      polygonPoints,
      ports: castPorts(createDefaultPorts(size, size)),
      style: getDefaultNodeStyle(type),
      connectable: true,
      zIndex: DEFAULT_Z_INDEX[type] ?? 20,
    };
  }

  // Default: rect, circle, ellipse, capsule, cylinder, triangle, zone, etc.
  const width = type === "capsule" || type === "ellipse" ? 80 : 60;
  const height = type === "capsule" || type === "ellipse" ? 40 : 60;
  return {
    id: `node-${Date.now()}`,
    type,
    label: [{ text: `${type}-${randomDigit(4)}` }],
    x,
    y,
    width,
    height,
    ports: castPorts(createDefaultPorts(width, height)),
    style: getDefaultNodeStyle(type),
    connectable: true,
    zIndex: DEFAULT_Z_INDEX[type] ?? 20,
  };
}

function buildLink(rawType: string, x: number, y: number): DiagramLink {
  const type = rawType.toLowerCase() as DiagramLink["type"];

  return {
    id: `link-${Date.now()}`,
    label: `${type}-${randomDigit(4)}`,
    type,
    points: [x, y, x + 50, y],
  };
}
