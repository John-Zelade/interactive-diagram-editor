import type { DiagramData } from "@/types/diagramTypes";

export const moveLinkByDelta = (
  diagram: DiagramData,
  linkId: string,
  dx: number,
  dy: number
): DiagramData => {
  return {
    ...diagram,
    links: diagram.links.map((link) => {
      if (link.id !== linkId) return link;

      const newPoints = link.points.map((p, i) =>
        i % 2 === 0 ? p + dx : p + dy
      );

      return {
        ...link,
        points: newPoints,
      };
    }),
  };
};

/* export const moveLinksNodesByGroup = (): DiagramData => {
  return {
    ...diagram,
    links: diagram.links.map((link) => {
      if (link.id !== linkId) return link;

      const newPoints = link.points.map((p, i) =>
        i % 2 === 0 ? p + dx : p + dy
      );

      return {
        ...link,
        points: newPoints,
      };
    }),
  };
};
 */