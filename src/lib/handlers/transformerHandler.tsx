import Konva from "konva";
import type { DiagramNode } from "@/types/diagramTypes";
import { updatePorts } from "../helper";

/**
 * Apply transformer changes to a node.
 * Supports Rect, Circle, Ellipse, Capsule, Cylinder.
 *
 * @param nodeRef - Konva node reference
 * @param node - DiagramNode data
 * @param onUpdate - callback to update node (e.g., setState or onSave)
 */
export const transformerHandler = (
  nodeRef: Konva.Node,
  node: DiagramNode,
  onUpdate: (updatedNode: DiagramNode) => void,
) => {
  if (!nodeRef) return;

  const shape = nodeRef as any; // Rect, Circle, Ellipse, Group, etc.

  // Get current scale
  const scaleX = shape.scaleX();
  const scaleY = shape.scaleY();

  // Reset scale after applying it to width/height
  shape.scaleX(1);
  shape.scaleY(1);

  let updatedNode: DiagramNode = { ...node };

  switch (node.type) {
    case "rect":
    case "motor":
    case "capsule":
    case "meter":
      updatedNode.width = Math.max(5, (node.width ?? 60) * scaleX);
      updatedNode.height = Math.max(5, (node.height ?? 60) * scaleY);

      updatedNode.ports = updatePorts(
        node.ports,
        updatedNode.width ?? 60,
        updatedNode.height ?? 60,
      );

      break;

    case "circle":
      const radius = Math.max(5, ((node.width ?? 60) / 2) * scaleX);
      updatedNode.width = radius * 2;
      updatedNode.height = radius * 2;
      updatedNode.ports = updatePorts(
        node.ports,
        updatedNode.width ?? 60,
        updatedNode.height ?? 60,
      );
      break;

    case "ellipse":
      updatedNode.width = Math.max(5, (node.width ?? 60) * scaleX);
      updatedNode.height = Math.max(5, (node.height ?? 40) * scaleY);
      updatedNode.ports = updatePorts(
        node.ports,
        updatedNode.width ?? 60,
        updatedNode.height ?? 60,
      );
      break;

    case "cylinder":
      updatedNode.width = Math.max(5, (node.width ?? 80) * scaleX);
      updatedNode.height = Math.max(5, (node.height ?? 120) * scaleY);
      updatedNode.ports = updatePorts(
        node.ports,
        updatedNode.width ?? 60,
        updatedNode.height ?? 60,
      );
      break;

    case "polygon": {
      const newWidth = Math.max(5, (node.width ?? 60) * scaleX);
      const newHeight = Math.max(5, (node.height ?? 60) * scaleY);

      const prevWidth = node.width ?? 60;
      const prevHeight = node.height ?? 60;

      // Scale each point proportionally to the new bounding box
      updatedNode.polygonPoints = (node.polygonPoints ?? []).map((pt) => ({
        x: (pt.x / prevWidth) * newWidth,
        y: (pt.y / prevHeight) * newHeight,
      }));

      updatedNode.width = newWidth;
      updatedNode.height = newHeight;
      updatedNode.ports = updatePorts(node.ports, newWidth, newHeight);
      break;
    }

    default:
      updatedNode.width = Math.max(5, (node.width ?? 60) * scaleX);
      updatedNode.height = Math.max(5, (node.height ?? 60) * scaleY);
      updatedNode.ports = updatePorts(
        node.ports,
        updatedNode.width ?? 60,
        updatedNode.height ?? 60,
      );
  }

  // Convert center to top-left
  updatedNode.x = shape.x() - (updatedNode.width ?? 60) / 2;
  updatedNode.y = shape.y() - (updatedNode.height ?? 60) / 2;

  // Update rotation
  updatedNode.rotation = shape.rotation() ?? 0;

  // Call the update callback
  onUpdate(updatedNode);
};
