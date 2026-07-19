import type { DiagramData } from "@/types/diagramTypes";

// ── Node zIndex ─────────────────────────────────────────────────────────────

export function bringToFront(
  diagram: DiagramData,
  nodeId: string,
): DiagramData {
  if (!diagram.nodes.length) return diagram;
  const maxZ = Math.max(...diagram.nodes.map((n) => n.zIndex ?? 0));
  return {
    ...diagram,
    nodes: diagram.nodes.map((n) =>
      n.id === nodeId ? { ...n, zIndex: maxZ + 1 } : n,
    ),
  };
}

export function sendToBack(diagram: DiagramData, nodeId: string): DiagramData {
  if (!diagram.nodes.length) return diagram;
  const minZ = Math.min(...diagram.nodes.map((n) => n.zIndex ?? 0));
  return {
    ...diagram,
    nodes: diagram.nodes.map((n) =>
      n.id === nodeId ? { ...n, zIndex: minZ - 1 } : n,
    ),
  };
}

export function bringForward(
  diagram: DiagramData,
  nodeId: string,
): DiagramData {
  const node = diagram.nodes.find((n) => n.id === nodeId);
  if (!node) return diagram;

  const currentZ = node.zIndex ?? 0;
  const nextAbove = diagram.nodes
    .filter((n) => n.id !== nodeId && (n.zIndex ?? 0) >= currentZ)
    .sort((a, b) => (a.zIndex ?? 0) - (b.zIndex ?? 0))[0];

  if (!nextAbove) return diagram;

  return {
    ...diagram,
    nodes: diagram.nodes.map((n) =>
      n.id === nodeId ? { ...n, zIndex: (nextAbove.zIndex ?? 0) + 1 } : n,
    ),
  };
}

export function sendBackward(
  diagram: DiagramData,
  nodeId: string,
): DiagramData {
  const node = diagram.nodes.find((n) => n.id === nodeId);
  if (!node) return diagram;

  const currentZ = node.zIndex ?? 0;
  const nextBelow = diagram.nodes
    .filter((n) => n.id !== nodeId && (n.zIndex ?? 0) <= currentZ)
    .sort((a, b) => (b.zIndex ?? 0) - (a.zIndex ?? 0))[0];

  if (!nextBelow) return diagram;

  return {
    ...diagram,
    nodes: diagram.nodes.map((n) =>
      n.id === nodeId ? { ...n, zIndex: (nextBelow.zIndex ?? 0) - 1 } : n,
    ),
  };
}

// ── Link zIndex ─────────────────────────────────────────────────────────────

export function bringLinkToFront(
  diagram: DiagramData,
  linkId: string,
): DiagramData {
  if (!diagram.links.length) return diagram;
  const maxZ = Math.max(...diagram.links.map((l) => l.zIndex ?? 0));
  return {
    ...diagram,
    links: diagram.links.map((l) =>
      l.id === linkId ? { ...l, zIndex: maxZ + 1 } : l,
    ),
  };
}

export function sendLinkToBack(
  diagram: DiagramData,
  linkId: string,
): DiagramData {
  if (!diagram.links.length) return diagram;
  const minZ = Math.min(...diagram.links.map((l) => l.zIndex ?? 0));
  return {
    ...diagram,
    links: diagram.links.map((l) =>
      l.id === linkId ? { ...l, zIndex: minZ - 1 } : l,
    ),
  };
}

export function bringLinkForward(
  diagram: DiagramData,
  linkId: string,
): DiagramData {
  const link = diagram.links.find((l) => l.id === linkId);
  if (!link) return diagram;

  const currentZ = link.zIndex ?? 0;
  const nextAbove = diagram.links
    .filter((l) => l.id !== linkId && (l.zIndex ?? 0) >= currentZ)
    .sort((a, b) => (a.zIndex ?? 0) - (b.zIndex ?? 0))[0];

  if (!nextAbove) return diagram; // already on top

  return {
    ...diagram,
    links: diagram.links.map((l) =>
      l.id === linkId ? { ...l, zIndex: (nextAbove.zIndex ?? 0) + 1 } : l,
    ),
  };
}

export function sendLinkBackward(
  diagram: DiagramData,
  linkId: string,
): DiagramData {
  const link = diagram.links.find((l) => l.id === linkId);
  if (!link) return diagram;

  const currentZ = link.zIndex ?? 0;
  const nextBelow = diagram.links
    .filter((l) => l.id !== linkId && (l.zIndex ?? 0) <= currentZ)
    .sort((a, b) => (b.zIndex ?? 0) - (a.zIndex ?? 0))[0];

  if (!nextBelow) return diagram; // already at bottom

  return {
    ...diagram,
    links: diagram.links.map((l) =>
      l.id === linkId ? { ...l, zIndex: (nextBelow.zIndex ?? 0) - 1 } : l,
    ),
  };
}
