import type {
  DiagramBackground,
  DiagramData,
  DiagramNode,
  GetNodeUnderHandleParams,
  LinkEndpoint,
  Style,
} from "@/types/diagramTypes";
import { Text } from "react-konva";

const SNAP_DISTANCE = 30;
export function getNodeBounds(node: any) {
  const width = node.width ?? 60;
  const height = node.height ?? 60;

  return {
    x: node.x,
    y: node.y,
    width,
    height,
    cx: node.x + width / 2,
    cy: node.y + height / 2,
  };
}

export function getNodeUnderHandle({
  nodes,
  x,
  y,
  snapDistance = SNAP_DISTANCE,
}: GetNodeUnderHandleParams) {
  return nodes.find((node: any) => {
    const { cx, cy, width, height } = getNodeBounds(node);
    const angle = ((node.rotation ?? 0) * Math.PI) / 180;

    const localX = (x - cx) * Math.cos(-angle) - (y - cy) * Math.sin(-angle);
    const localY = (x - cx) * Math.sin(-angle) + (y - cy) * Math.cos(-angle);

    return (
      localX >= -width / 2 - snapDistance &&
      localX <= width / 2 + snapDistance &&
      localY >= -height / 2 - snapDistance &&
      localY <= height / 2 + snapDistance
    );
  });
}

// --- Always snap to defined ports ---
export function getClosestPort({ node, x, y }: any) {
  if (!node.ports || node.ports.length === 0) {
    return { side: null, x, y };
  }

  const { cx, cy, width, height } = getNodeBounds(node);
  const angle = ((node.rotation ?? 0) * Math.PI) / 180;

  let closestPort = node.ports[0];
  let minDist = Infinity;

  for (const port of node.ports) {
    const portX = port.x - width / 2;
    const portY = port.y - height / 2;

    const rotatedX = cx + portX * Math.cos(angle) - portY * Math.sin(angle);
    const rotatedY = cy + portX * Math.sin(angle) + portY * Math.cos(angle);

    const dist = Math.hypot(rotatedX - x, rotatedY - y);
    if (dist < minDist) {
      minDist = dist;
      closestPort = port;
    }
  }

  const finalX =
    cx +
    (closestPort.x - width / 2) * Math.cos(angle) -
    (closestPort.y - height / 2) * Math.sin(angle);
  const finalY =
    cy +
    (closestPort.x - width / 2) * Math.sin(angle) +
    (closestPort.y - height / 2) * Math.cos(angle);

  // Use `position` — that's what actually exists on port objects
  return { side: closestPort.position ?? closestPort.id ?? null, x: finalX, y: finalY };
}

export const getLinkMidPoint = (points: number[]) => {
  if (points.length < 4) return { x: 0, y: 0 };
  const x1 = points[0];
  const y1 = points[1];
  const x2 = points[points.length - 2];
  const y2 = points[points.length - 1];
  return { x: (x1 + x2) / 2, y: (y1 + y2) / 2 };
};

export const getLinkAngle = (points: number[]) => {
  if (points.length < 4) return 0;
  const dx = points[points.length - 2] - points[0];
  const dy = points[points.length - 1] - points[1];
  return (Math.atan2(dy, dx) * 180) / Math.PI;
};

export const randomDigit = (num: number) => {
  const min = Math.pow(10, num - 1);
  const max = Math.pow(10, num) - 1;
  return Math.floor(Math.random() * (max - min + 1)) + min;
};

//used to check if link to and from is an array
export function isEndpointArray(
  endpoint: LinkEndpoint | LinkEndpoint[],
): endpoint is LinkEndpoint[] {
  return Array.isArray(endpoint);
}

export const endpointHasNode = (
  endpoint: LinkEndpoint | LinkEndpoint[] | undefined,
  nodeId: string,
) => {
  if (!endpoint) return false;

  if (isEndpointArray(endpoint)) {
    return endpoint.some((e) => e.node === nodeId);
  }

  return endpoint.node === nodeId;
};

//helps to recalculate the port after transform / resize
export const updatePorts = (
  ports: DiagramNode["ports"],
  width: number,
  height: number,
) => {
  if (!ports) return ports;

  return ports.map((port) => {
    switch (port.position) {
      case "top":
        return { ...port, x: width / 2, y: 0 };

      case "right":
        return { ...port, x: width, y: height / 2 };

      case "bottom":
        return { ...port, x: width / 2, y: height };

      case "left":
        return { ...port, x: 0, y: height / 2 };

      default:
        return port;
    }
  });
};

export const createDefaultPorts = (width: number, height: number) => [
  {
    x: width / 2,
    y: 0,
    type: "both",
    position: "top",
  },
  {
    x: width,
    y: height / 2,
    type: "both",
    position: "right",
  },
  {
    x: width / 2,
    y: height,
    type: "both",
    position: "bottom",
  },
  {
    x: 0,
    y: height / 2,
    type: "both",
    position: "left",
  },
];

export const createTeePorts = (size = 30) => [
  { x: 0, y: size / 2, type: "both" },
  { x: size, y: size / 2, type: "both" },
  { x: size / 2, y: 0, type: "both" },
];

export const createCrossPorts = (size = 30) => [
  { x: 0, y: size / 2, type: "both" },
  { x: size, y: size / 2, type: "both" },
  { x: size / 2, y: 0, type: "both" },
  { x: size / 2, y: size, type: "both" },
];

export const createValvePorts = (size = 30) => [
  { x: 0, y: size / 2, type: "both" },
  { x: size, y: size / 2, type: "both" },
];

// Moves a point along with the node, without snapping to any other port
export function movePointWithNode(
  node: any,
  point: { x: number; y: number },
  dx: number,
  dy: number,
  portId?: string,
) {
  return {
    x: point.x + dx,
    y: point.y + dy,
  };
}

/* Rotates a point around a center by a given angle in degrees */
export function rotatePoint(
  point: { x: number; y: number },
  center: { x: number; y: number },
  angle: number,
) {
  const rad = (angle * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  const dx = point.x - center.x;
  const dy = point.y - center.y;

  return {
    x: center.x + dx * cos - dy * sin,
    y: center.y + dx * sin + dy * cos,
  };
}

/* Updates links after a node has been transformed (moved or resized) */
export function updateLinksAfterTransform(
  diagram: DiagramData,
  nodeId: string,
): DiagramData {
  const node = diagram.nodes.find((n) => n.id === nodeId);
  if (!node) return diagram;

  const nodeWidth = node.width ?? 60;
  const nodeHeight = node.height ?? 60;
  const nodeCx = node.x + nodeWidth / 2;
  const nodeCy = node.y + nodeHeight / 2;
  const angle = node.rotation ?? 0;

  const updatedLinks = diagram.links.map((link) => {
    const newPoints = [...link.points];

    const endpoints: LinkEndpoint[] = Array.isArray(link.endpoints)
      ? link.endpoints.map((ep) => ({ ...ep }))
      : link.endpoints
        ? [{ ...link.endpoints }]
        : [];

    endpoints.forEach((ep) => {
      if (ep.node !== nodeId) return;

      const isLegacyUndefined =
        !ep.port || ep.port === "undefined" || ep.port === "null";

      // ── Find port by position (new data) or fall back to closest (legacy) ──
      let worldPort: { x: number; y: number } | null = null;

      if (!isLegacyUndefined && node.ports?.length) {
        // Match by position string: "top" | "right" | "bottom" | "left"
        const port = node.ports.find((p) => (p.position ?? p.id) === ep.port);

        if (port) {
          worldPort = rotatePoint(
            { x: node.x + (port.x ?? 0), y: node.y + (port.y ?? 0) },
            { x: nodeCx, y: nodeCy },
            angle,
          );
        }
      }

      // ── Legacy fallback: snap to closest port to the current point ────────
      if (!worldPort && node.ports?.length) {
        const isFrom = ep.role === "from";
        const refX = isFrom ? newPoints[0] : newPoints[newPoints.length - 2];
        const refY = isFrom ? newPoints[1] : newPoints[newPoints.length - 1];

        const closest = getClosestPort({ node, x: refX, y: refY });
        worldPort = { x: closest.x, y: closest.y };
      }

      if (!worldPort) return;

      if (ep.role === "from") {
        newPoints[0] = worldPort.x;
        newPoints[1] = worldPort.y;
      } else if (ep.role === "to") {
        const last = newPoints.length - 2;
        newPoints[last] = worldPort.x;
        newPoints[last + 1] = worldPort.y;
      }
    });

    return { ...link, points: newPoints, endpoints };
  });

  return { ...diagram, links: updatedLinks };
}

/**
 * DEBOUNCE HELPER
 * ----------------
 * Delays invoking a function until after `wait` milliseconds have
 * elapsed since the last time it was invoked.
 * Reducing frequent updates
 */
export function debounce<F extends (...args: any[]) => void>(
  func: F,
  wait = 200,
) {
  let timeout: ReturnType<typeof setTimeout> | null = null;

  const debounced = (...args: Parameters<F>) => {
    if (timeout) clearTimeout(timeout);
    timeout = setTimeout(() => {
      func(...args);
    }, wait);
  };

  debounced.cancel = () => {
    if (timeout) clearTimeout(timeout);
    timeout = null;
  };

  return debounced;
}

export const getBg = (
  backgrounds: DiagramBackground[] | undefined,
  type: DiagramBackground["type"],
): DiagramBackground | undefined => backgrounds?.find((b) => b.type === type);

// Converts stroke style to Konva-compatible dash array
// used to convert from our internal strokeStyle + strokeWidth to the strokeDash array that Konva uses for dashed lines
export function getStrokeDash(
  strokeStyle?: Style["strokeStyle"],
  strokeWidth: number = 1,
): number[] | undefined {
  const w = Math.max(1, strokeWidth);
  switch (strokeStyle) {
    case "dotted":
      return [w, w * 3];
    case "dashed":
      return [w * 4, w * 3];
    case "long-dash":
      return [w * 10, w * 3];
    case "dash-dot":
      return [w * 6, w * 2, w, w * 2];
    default:
      return undefined; // solid
  }
}
