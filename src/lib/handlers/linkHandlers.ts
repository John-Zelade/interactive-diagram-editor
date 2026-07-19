import type { DiagramData } from "@/types/diagramTypes";

export function updateLinkPoint(
  diagram: DiagramData,
  linkId: string,
  pointIndex: number,
  x: number,
  y: number
): DiagramData {
  const updatedLinks = diagram.links.map((link) => {
    if (link.id !== linkId) return link;
    const newPoints = [...link.points];
    newPoints[pointIndex] = x;
    newPoints[pointIndex + 1] = y;
    return { ...link, points: newPoints };
  });

  return { ...diagram, links: updatedLinks };
}

export function updateLinkOnClick(
  diagram: DiagramData,
  linkId: string,
  clickX: number,
  clickY: number
): DiagramData {
  const link = diagram.links.find((l) => l.id === linkId);
  if (!link) return diagram;

  const points = link.points.slice(); // copy

  // Find closest segment to click
  let minDist = Infinity;
  let insertIndex = 0;

  for (let i = 0; i < points.length - 2; i += 2) {
    const x1 = points[i];
    const y1 = points[i + 1];
    const x2 = points[i + 2];
    const y2 = points[i + 3];

    // Distance from click to segment
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lengthSq = dx * dx + dy * dy;
    const t = Math.max(
      0,
      Math.min(1, ((clickX - x1) * dx + (clickY - y1) * dy) / lengthSq)
    );
    const projX = x1 + t * dx;
    const projY = y1 + t * dy;

    const dist = Math.hypot(clickX - projX, clickY - projY);
    if (dist < minDist) {
      minDist = dist;
      insertIndex = i + 2; // insert after this point
    }
  }

  // Insert new point at click position
  points.splice(insertIndex, 0, clickX, clickY);

  const updatedLinks = diagram.links.map((l) =>
    l.id === linkId ? { ...l, points } : l
  );

  return { ...diagram, links: updatedLinks };
}
