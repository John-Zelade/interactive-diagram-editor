import { useEffect } from "react";
import Konva from "konva";
import type { DiagramData } from "@/types/diagramTypes";

export const useTransformerForSelection = (
  transformerRef: React.RefObject<Konva.Transformer | null>,
  stageRef: React.RefObject<Konva.Stage | null>,
  selectedNodes: string[],
  selectedLinks: string[],
  diagram: DiagramData,
  isSelectedNodeText: boolean
) => {
  useEffect(() => {
    if (!transformerRef.current || !stageRef.current) return;

    const stage = stageRef.current;

    // If a text node is selected
    if (isSelectedNodeText && selectedNodes.length === 1) {
      const textNode = stage.findOne(`#${selectedNodes[0]}`);
      if (textNode) {
        transformerRef.current.nodes();
        transformerRef.current.getLayer()?.batchDraw();
      }
      return;
    }

    // Hide transformer if a single link is selected
    const isSingleLinkSelected =
      selectedLinks.length === 1 && selectedNodes.length === 0;

    if (isSingleLinkSelected) {
      transformerRef.current.nodes([]); // hide border
      transformerRef.current.getLayer()?.batchDraw();
      return;
    }

    const selectedIds = [...selectedNodes, ...selectedLinks];

    const nodes: Konva.Node[] = selectedIds
      .map((id) => {
        //Try node first
        let node = stage.findOne(`#${id}`);
        if (node) return node;

        //Fallback to link
        node = stage.findOne(`#link-${id}`);
        return node || null;
      })
      .filter(Boolean) as Konva.Node[];

    transformerRef.current.nodes(nodes);
    transformerRef.current.getLayer()?.batchDraw();
  }, [selectedNodes, selectedLinks, diagram, transformerRef, stageRef]);
};
