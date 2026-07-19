import type { DiagramData, LinkEndpoint } from "@/types/diagramTypes";
import { isEndpointArray, movePointWithNode } from "../helper";

export function updateNodePosition(
  diagram: DiagramData,
  nodeId: string,
  x: number,
  y: number,
  nodeWidth: number,
  nodeHeight: number,
): DiagramData {
  const prevNode = diagram.nodes.find((n) => n.id === nodeId);
  if (!prevNode) return diagram;

  const dx = x - prevNode.x;
  const dy = y - prevNode.y;

  const updatedNodes = diagram.nodes.map((n) =>
    n.id === nodeId ? { ...n, x, y } : n,
  );

  const updatedLinks = diagram.links.map((link) => {
    const newPoints = [...link.points];

    // Normalize endpoints
    const endpoints: LinkEndpoint[] = Array.isArray(link.endpoints)
      ? link.endpoints
      : link.endpoints
        ? [link.endpoints]
        : [];

    endpoints.forEach((ep, i) => {
      if (ep.node !== nodeId || !ep.port) return; // skip if not this node or port missing

      const node = updatedNodes.find((n) => n.id === nodeId);
      if (!node) return;

      // Determine point index
      let pointIndex = 0;
      if (ep.role === "from") {
        pointIndex = 0;
      } else if (ep.role === "to") {
        pointIndex = newPoints.length - 2;
      } else {
        pointIndex = i * 2; // fallback for extra roles
      }

      const newPoint = movePointWithNode(
        node,
        { x: newPoints[pointIndex], y: newPoints[pointIndex + 1] },
        dx,
        dy,
        ep.port,
      );

      newPoints[pointIndex] = newPoint.x;
      newPoints[pointIndex + 1] = newPoint.y;
    });

    return { ...link, points: newPoints };
  });

  return { ...diagram, nodes: updatedNodes, links: updatedLinks };
}

export const moveGroupNodes = (
  diagram: DiagramData,
  groupId: string,
  dx: number,
  dy: number,
): DiagramData => {
  // Filter nodes that belong to the group
  const groupNodes = diagram.nodes.filter((n) => n.groupId === groupId);

  // Sequentially move each node using updateNodePosition
  let updatedDiagram = diagram;
  for (const node of groupNodes) {
    const newX = node.x + dx;
    const newY = node.y + dy;
    if (node.id) {
      updatedDiagram = updateNodePosition(
        updatedDiagram,
        node.id,
        newX,
        newY,
        node.width ?? 0,
        node.height ?? 0,
      );
    }
  }

  return updatedDiagram;
};
