import Konva from "konva";
import { useRef } from "react";

export function useEditorZoom(
  stageRef: React.RefObject<Konva.Stage | null>,
  isCtrlPressed: boolean,
  isZoomingRef: React.RefObject<boolean>,
  transformerRef: React.RefObject<Konva.Transformer | null>,
  selectedNodes: string[],
  selectedLinks: string[],
  scaleBy = 1.05
) {
  let raf = false;
  const zoomEndTimeout = useRef<NodeJS.Timeout | null>(null);

  return (e: any) => {
    e.evt.preventDefault();
    if (!isCtrlPressed) return;

    const stage = stageRef.current;
    if (!stage) return;
    if (raf) return;
    raf = true;

    //Begin zooming
    isZoomingRef.current = true;

    // Hide transformer during zoom
    if (transformerRef.current) {
      transformerRef.current.nodes([]); // detach all nodes
      transformerRef.current.getLayer()?.batchDraw();
    }

    const oldScale = stage.scaleX();
    const pointer = stage.getPointerPosition();
    if (!pointer) return;

    const mousePointTo = {
      x: (pointer.x - stage.x()) / oldScale,
      y: (pointer.y - stage.y()) / oldScale,
    };

    let direction = e.evt.deltaY > 0 ? 1 : -1;
    if (e.evt.ctrlKey) direction = -direction;

    const newScale = direction > 0 ? oldScale * scaleBy : oldScale / scaleBy;

    stage.scale({ x: newScale, y: newScale });
    stage.position({
      x: pointer.x - mousePointTo.x * newScale,
      y: pointer.y - mousePointTo.y * newScale,
    });

    // Draw only main layers during zoom for performance
    stage.children.forEach((layer) => {
      if (layer !== transformerRef.current?.getLayer()) {
        layer.batchDraw();
      }
    });

    requestAnimationFrame(() => {
      raf = false;
    });

    // After zoom ends, reattach transformer to previously selected nodes and links
    if (zoomEndTimeout.current) clearTimeout(zoomEndTimeout.current);
    zoomEndTimeout.current = setTimeout(() => {
      isZoomingRef.current = false;

      if (!transformerRef.current) return;

      const nodesToAttach = [
        ...(selectedNodes
          .map((id) => stage.findOne(`#${id}`))
          .filter(Boolean) as Konva.Node[]),
        ...(selectedLinks
          .map((id) => stage.findOne(`#link-${id}`))
          .filter(Boolean) as Konva.Node[]),
      ];

      transformerRef.current.nodes(nodesToAttach);
      transformerRef.current.getLayer()?.batchDraw();
    }, 50); // slightly smaller timeout
  };
}

export function useRuntimeZoom(
  stageRef: React.RefObject<Konva.Stage | null>,
  isCtrlPressed: boolean,
  scaleBy = 1.05
) {
  let raf = false;

  return (e: any) => {
    e.evt.preventDefault();
    if (!isCtrlPressed) return;

    const stage = stageRef.current;
    if (!stage || raf) return;

    raf = true;

    const oldScale = stage.scaleX();
    const pointer = stage.getPointerPosition();
    if (!pointer) return;

    const mousePointTo = {
      x: (pointer.x - stage.x()) / oldScale,
      y: (pointer.y - stage.y()) / oldScale,
    };

    let direction = e.evt.deltaY > 0 ? 1 : -1;
    if (e.evt.ctrlKey) direction = -direction;

    const newScale = direction > 0 ? oldScale * scaleBy : oldScale / scaleBy;

    stage.scale({ x: newScale, y: newScale });
    stage.position({
      x: pointer.x - mousePointTo.x * newScale,
      y: pointer.y - mousePointTo.y * newScale,
    });

    stage.batchDraw();

    requestAnimationFrame(() => {
      raf = false;
    });
  };
}
