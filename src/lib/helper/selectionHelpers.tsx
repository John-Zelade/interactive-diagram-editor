import type { DiagramData, DiagramNode } from "@/types/diagramTypes";

/**
 * Returns info about the currently selected nodes and links.
 */
export function getSelectionInfo(
  diagram: DiagramData,
  selectedNodes: string[],
  selectedLinks: string[],
) {
  // Multi-select or link selected
  const isMultiOrLinkSelected =
    selectedLinks.length >= 1 || selectedNodes.length > 1;

  // Selected nodes
  const selectedNodeObjects: DiagramNode[] = selectedNodes
    .map((id) => diagram.nodes.find((n) => n.id === id))
    .filter((n): n is DiagramNode => !!n); // Type guard

  // Check if any selected node is a circle
  const isSelectedNodeCircle = selectedNodeObjects.some(
    (n) => n.type === "circle",
  );

  // Check if any selected node is a text
  const isSelectedNodeText = selectedNodeObjects.some((n) => n.type === "text");

  // Check if any selected node is non-resizable (fittings)
  const isSelectedNodeFittings = selectedNodeObjects.some(
    (n) => n.resizable === false,
  );

  return {
    isMultiOrLinkSelected,
    isSelectedNodeCircle,
    isSelectedNodeFittings,
    isSelectedNodeText,
  };
}

export const getDefaultNodeStyle = (type: string) => {
  // common defaults for all nodes
  const base = {
    fill: "#ffffff",
    stroke: "#111827",
    strokeWidth: 2,
    opacity: 1,
    cornerRadius: 4,
  };

  // customize per type if needed
  switch (type) {
    case "text":
      return {
        ...base,
        fill: "transparent",
        stroke: "transparent",
        strokeWidth: 0,
        fontSize: 12,
        fillText: "#111827",
      };

    case "pipe":
      return {
        ...base,
        fill: "transparent",
        stroke: "#26c6da",
        strokeWidth: 6,
        opacity: 1,
      };

    case "water-pump":
    case "motor":
    case "sprinkler":
    case "meter":
      // these are icon-like nodes (mostly custom)
      return {
        ...base,
        fill: "transparent",
        stroke: "transparent",
        strokeWidth: 0,
        opacity: 1,
      };

    case "capsule":
      return {
        ...base,
        cornerRadius: 50,
      };

    default:
      return base;
  }
};

