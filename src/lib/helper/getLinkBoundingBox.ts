import type { DiagramLink } from "@/types/diagramTypes";

export const getLinkBoundingBox = (link: DiagramLink) => {
  const xs = link.points.filter((_, i) => i % 2 === 0); // x coordinates
  const ys = link.points.filter((_, i) => i % 2 !== 0); // y coordinates
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
};
