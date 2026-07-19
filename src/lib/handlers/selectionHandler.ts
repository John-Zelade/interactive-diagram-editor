// handlers/selectionHandlers.ts
import Konva from "konva";
import type { DiagramData } from "@/types/diagramTypes";
import { getLinkBoundingBox } from "@/lib/helper/getLinkBoundingBox";
import { endpointHasNode } from "../helper";

interface SelectionHandlerParams {
  e: any;
  stageRef: React.RefObject<Konva.Stage | null>;
  selectionRectRef: React.RefObject<Konva.Rect | null>;
  diagram: DiagramData;
  setSelectionBox: React.Dispatch<React.SetStateAction<Konva.RectConfig>>;
  setSelectedNodeIds: React.Dispatch<React.SetStateAction<string[]>>;
  setSelectedLinkIds: React.Dispatch<React.SetStateAction<string[]>>;
}

export const handleStageMouseUp = ({
  e,
  stageRef,
  selectionRectRef,
  diagram,
  setSelectionBox,
  setSelectedNodeIds,
  setSelectedLinkIds,
}: SelectionHandlerParams) => {
  const stage = stageRef.current;
  if (!selectionRectRef.current?.visible() || !stage) return;

  const box = selectionRectRef.current.getClientRect();

  //Adjust node/link coordinates to account for stage zoom and pan
  const scaleX = stage.scaleX();
  const scaleY = stage.scaleY();
  const stageX = stage.x();
  const stageY = stage.y();

  //Nodes
  const intersectedNodeIds = diagram.nodes
    .filter((node) => {
      const nodeRect = {
        x: node.x * scaleX + stageX,
        y: node.y * scaleY + stageY,
        width: (node.width ?? 0) * scaleX,
        height: (node.height ?? 0) * scaleY,
      };
      return Konva.Util.haveIntersection(box, nodeRect);
    })
    .map((n) => n.id)
    .filter((id): id is string => !!id);

  //Links
  const intersectedLinkIds = diagram.links
    .filter((link) => {
      const linkBox = getLinkBoundingBox(link);
      const scaledBox = {
        x: linkBox.x * scaleX + stageX,
        y: linkBox.y * scaleY + stageY,
        width: linkBox.width * scaleX,
        height: linkBox.height * scaleY,
      };
      return Konva.Util.haveIntersection(box, scaledBox);
    })
    .map((l) => l.id)
    .filter((id): id is string => !!id);

  setSelectedNodeIds(intersectedNodeIds);
  setSelectedLinkIds(intersectedLinkIds);

  //if (intersectedLinkIds.length > 1) {
  //  setSelectedLinkIds(intersectedLinkIds);
  //}

  setSelectionBox((prev) => ({ ...prev, visible: false }));
};
