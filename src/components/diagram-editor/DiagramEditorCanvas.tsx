import {
  Stage,
  Layer,
  Rect,
  Circle,
  Group,
  Transformer,
  Image,
  Text,
} from "react-konva";
import Konva from "konva";
import { Portal } from "react-konva-utils";
import water_meter from "../../assets/water-meter.png";
import useImage from "use-image";
import type {
  DiagramBackground,
  DiagramData,
  DiagramLink,
  DiagramNode,
  LinkEndpoint,
} from "@/types/diagramTypes";
import { useEditorZoom } from "@/hooks/user-zoom";
import { useEffect, useMemo, useRef, useState } from "react";
import { updateNodePosition } from "../../lib/handlers/nodeHandlers";
import {
  updateLinkOnClick,
  updateLinkPoint,
} from "../../lib/handlers/linkHandlers";
import { GridComponent } from "./Grid";
import { handleStageMouseUp } from "@/lib/handlers/selectionHandler";
import {
  createCrossPorts,
  createDefaultPorts,
  createTeePorts,
  createValvePorts,
  endpointHasNode,
  getBg,
  getClosestPort,
  getNodeUnderHandle,
  randomDigit,
  updateLinksAfterTransform,
} from "@/lib/helper";

import { Links } from "../diagram-components/connectors";
import { useTheme } from "../providers/theme-provider";
import { useDiagramStore } from "@/store/useDiagramStore";
import { transformerHandler } from "@/lib/handlers/transformerHandler";
import { handleKeyDown, handleKeyUp } from "@/hooks/use-keyboard-event";
import { moveLinkByDelta } from "@/lib/handlers/moveLinkByDelta";
import { useTransformerForSelection } from "@/hooks";
import {
  getDefaultNodeStyle,
  getSelectionInfo,
} from "@/lib/helper/selectionHelpers";
import { useSelectNode } from "@/store/useSelectNode";
import { DEFAULT_Z_INDEX } from "@/lib/constants";
import { useSelectLink } from "@/store/useSelectLink";
import { Nodes } from "../diagram-components/shapes";
import { Info } from "lucide-react";
import { handleDrop } from "@/lib/handlers/onDropStageHandler";

interface Props {
  diagram: DiagramData;
  onSave: (data: DiagramData, isDragEnd?: boolean, force?: boolean) => void;
}

const SNAP_DISTANCE = 10;

export default function DiagramEditorCanvas({ diagram, onSave }: Props) {
  const { theme } = useTheme();

  // ── Derive background layers from diagram.backgrounds ────────────────────
  const imageBg = getBg(diagram.backgrounds, "image");
  const gridBg = getBg(diagram.backgrounds, "grid");

  // ── Background image — only load when source changes ─────────────────────
  const [bgImage] = useImage(
    imageBg?.enabled && imageBg?.source ? imageBg.source : "",
  );

  /* Polygon editing variables */
  const [editingPolygonId, setEditingPolygonId] = useState<string | null>(null);

  const [snapHighlight, setSnapHighlight] = useState<{
    x: number;
    y: number;
  } | null>(null);
  const [stageSize, setStageSize] = useState({ width: 1200, height: 700 });
  const [selectionBox, setSelectionBox] = useState<Konva.RectConfig>({
    x: 0,
    y: 0,
    width: 0,
    height: 0,
    visible: false,
  });

  const [isCtrlPressed, setIsCtrlPressed] = useState<boolean>(false);
  const selectionRectRef = useRef<Konva.Rect>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  //Hanles Zoom / Resize
  const isZoomingRef = useRef(false);

  const stageRef = useRef<Konva.Stage>(null);
  const setStageRef = useDiagramStore((state) => state.setStageRef);

  useEffect(() => {
    if (stageRef.current) setStageRef(stageRef);
  }, [stageRef, setStageRef]);

  const transformerRef = useRef<Konva.Transformer>(null);

  const { selectedNodes, setSelectedNode, clearSelection } = useSelectNode();
  const { setSelectedLink, clearLinkSelection } = useSelectLink();
  const [selectedNodeIds, setSelectedNodeIds] = useState<string[]>([]); //ids for nodes
  const [selectedLinkIds, setSelectedLinkIds] = useState<string[]>([]); //ids for links

  /* Helper function to get selection info */
  const {
    isMultiOrLinkSelected,
    isSelectedNodeCircle,
    isSelectedNodeFittings,
    isSelectedNodeText,
  } = getSelectionInfo(diagram, selectedNodeIds, selectedLinkIds);

  const handleWheelZoom = useEditorZoom(
    stageRef,
    isCtrlPressed,
    isZoomingRef,
    transformerRef,
    selectedNodeIds,
    selectedLinkIds,
  );
  const [img] = useImage(water_meter);

  useEffect(() => {
    const updateSize = () => {
      if (containerRef.current) {
        setStageSize({
          width: containerRef.current.offsetWidth,
          height: containerRef.current.offsetHeight,
        });
      }
    };

    updateSize();

    let timeoutId: NodeJS.Timeout;
    const resizeObserver = new ResizeObserver(() => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(updateSize, 100); // Debounce 100ms
    });

    if (containerRef.current) {
      resizeObserver.observe(containerRef.current);
    }

    window.addEventListener("resize", updateSize);

    return () => {
      clearTimeout(timeoutId);
      resizeObserver.disconnect();
      window.removeEventListener("resize", updateSize);
    };
  }, []);

  const handleLinkPointMove = (linkId: string, pointIndex: number, e: any) => {
    const x = e.target.x();
    const y = e.target.y();

    //Detect node under handle
    const targetNode = getNodeUnderHandle({
      nodes: diagram.nodes.filter((n) => n.type !== "zone" && n.connectable),
      x,
      y,
      snapDistance: SNAP_DISTANCE,
    });

    let snapX = x;
    let snapY = y;

    if (targetNode) {
      const port = getClosestPort({ node: targetNode, x, y });
      if (!port) return;

      // port.x/y could be 0 which is falsy, use nullish coalescing
      snapX = port.x ?? x;
      snapY = port.y ?? y;

      setSnapHighlight({ x: snapX, y: snapY });
    } else {
      // Hide circle if not snapping
      setSnapHighlight(null);
    }

    onSave(updateLinkPoint(diagram, linkId, pointIndex, snapX, snapY));
    //Update Circle position directly
    e.target.position({ x: snapX, y: snapY });
    e.target.getLayer()?.batchDraw();
  };

  const handleLinkPointEnd = (linkId: string, pointIndex: number, e: any) => {
    const x = e.target.x();
    const y = e.target.y();

    const targetNode = getNodeUnderHandle({
      nodes: diagram.nodes.filter((n) => n.type !== "zone"),
      x,
      y,
      snapDistance: SNAP_DISTANCE,
    });

    // Update the point coordinates first
    const updated = updateLinkPoint(diagram, linkId, pointIndex, x, y);

    const updatedLinks: DiagramLink[] = updated.links.map((l) => {
      if (l.id !== linkId) return l;

      const isStart = pointIndex === 0;
      const isEnd = pointIndex === l.points.length - 2;

      if (!isStart && !isEnd) return l; // middle points → no node connections

      // Normalize endpoints to array
      const endpoints = Array.isArray(l.endpoints)
        ? l.endpoints
        : l.endpoints
          ? [l.endpoints]
          : [];

      // Remove old endpoint for this role
      const newEndpoints = endpoints.filter(
        (ep) =>
          (isStart && ep.role !== "from") ||
          (isEnd && ep.role !== "to") ||
          (!isStart && !isEnd),
      );

      if (targetNode) {
        const port = getClosestPort({ node: targetNode, x, y });
        if (port) {
          // Use port.side directly, only push if it's a real value
          const portId = port.side ?? null;

          if (isStart) {
            newEndpoints.push({
              role: "from",
              link: l.id!,
              node: targetNode.id!,
              port: portId, // will be "top" | "right" | "bottom" | "left" | null
            });
          }
          if (isEnd) {
            newEndpoints.push({
              role: "to",
              link: l.id!,
              node: targetNode.id!,
              port: portId,
            });
          }
        }
      }

      return {
        ...l,
        points: l.points,
        endpoints: newEndpoints,
      };
    });

    onSave({ ...updated, links: updatedLinks }, true);
    setSnapHighlight(null);
  };

  /*  Handle mouse down on the stage to start a group selection or creating polygon */
  const handleStageMouseDown = (e: any) => {
    if (e.target === stageRef.current) {
      // While editing a polygon, clicks on the empty canvas add a new point
      if (editingPolygonId && !isCtrlPressed) {
        const pos = stageRef.current!.getRelativePointerPosition()!;

        const polygonNode = diagram.nodes.find(
          (n) => n.id === editingPolygonId,
        );

        if (polygonNode && (polygonNode.polygonPoints ?? []).length >= 3) {
          const pts = polygonNode.polygonPoints!;

          // Convert stage coords to polygon-local coords
          const localX = pos.x - (polygonNode.x ?? 0);
          const localY = pos.y - (polygonNode.y ?? 0);

          // Find the closest edge to insert the new point on
          let minDist = Infinity;
          let insertIndex = 1;

          for (let i = 0; i < pts.length; i++) {
            const a = pts[i];
            const b = pts[(i + 1) % pts.length];
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const lenSq = dx * dx + dy * dy;
            const t =
              lenSq === 0
                ? 0
                : Math.max(
                    0,
                    Math.min(
                      1,
                      ((localX - a.x) * dx + (localY - a.y) * dy) / lenSq,
                    ),
                  );
            const dist = Math.hypot(
              localX - (a.x + t * dx),
              localY - (a.y + t * dy),
            );
            if (dist < minDist) {
              minDist = dist;
              insertIndex = i + 1;
            }
          }

          const newPts = [...pts];
          newPts.splice(insertIndex, 0, { x: localX, y: localY });

          onSave(
            {
              ...diagram,
              nodes: diagram.nodes.map((n) =>
                n.id === editingPolygonId ? { ...n, polygonPoints: newPts } : n,
              ),
            },
            true,
          );
        }

        return;
      }

      // Start selection rectangle
      const pos = stageRef.current!.getRelativePointerPosition()!;
      setSelectionBox({
        x: pos.x,
        y: pos.y,
        width: 0,
        height: 0,
        visible: true,
      });

      clearSelection();
      clearLinkSelection();

      setSelectedNodeIds([]);
      setSelectedLinkIds([]); // clear previous selection
      transformerRef.current?.nodes([]);
    }
  };
  /*   Handle mouse move on the stage for group selection. */
  const handleStageMouseMove = () => {
    if (!selectionBox.visible) return;
    const pos = stageRef.current!.getRelativePointerPosition()!;
    setSelectionBox((prev) => ({
      ...prev,
      width: pos.x - prev.x!,
      height: pos.y - prev.y!,
    }));
  };

  /* use to add node in selectedNodeIds state */
  const handleNodeClick = (id: string, node: DiagramNode, e?: MouseEvent) => {
    const isMulti = e?.ctrlKey || e?.metaKey;
    setSelectedNode(node, isMulti);
    setSelectedNodeIds(
      isMulti
        ? (prev) =>
            prev.includes(id) ? prev.filter((n) => n !== id) : [...prev, id]
        : [id],
    );
  };

  /* use to add link in selectedLinkIds state */
  const handleLinkClick = (id: string, link: DiagramLink, e?: MouseEvent) => {
    const isMulti = e?.ctrlKey || e?.metaKey;
    setSelectedLink(link, isMulti);
    setSelectedLinkIds(
      isMulti
        ? (prev) =>
            prev.includes(id) ? prev.filter((l) => l !== id) : [...prev, id]
        : [id],
    );
  };

  /* Use to add new point in link */
  const handleAddLinkPoint = (
    linkId: string,
    e: Konva.KonvaEventObject<MouseEvent>,
  ) => {
    const stage = stageRef.current;
    if (!stage) return;

    const pos = stage.getRelativePointerPosition();
    if (!pos) return;

    const updatedDiagram = updateLinkOnClick(diagram, linkId, pos.x, pos.y);
    onSave(updatedDiagram, true);
  };

  //handles transformer for selection
  useTransformerForSelection(
    transformerRef,
    stageRef,
    selectedNodeIds,
    selectedLinkIds,
    diagram,
    isSelectedNodeText,
  );

  useEffect(() => {
    // Create a listener for keyboard events
    const keyDownListener = (e: KeyboardEvent) =>
      handleKeyDown(
        e,
        diagram,
        selectedNodeIds,
        selectedLinkIds,
        onSave,
        setSelectedNodeIds,
        setSelectedLinkIds,
        setIsCtrlPressed,
      );

    const keyUpListener = (e: KeyboardEvent) =>
      handleKeyUp(e, setIsCtrlPressed);

    window.addEventListener("keydown", keyDownListener);
    window.addEventListener("keyup", keyUpListener);

    return () => {
      window.removeEventListener("keydown", keyDownListener);
      window.removeEventListener("keyup", keyUpListener);
    };
  }, [selectedNodeIds, selectedLinkIds, diagram, onSave]);

  /* Handle movement of selected components */
  const isAlreadyMovingRef = useRef(false);
  const handleSelectedComponentMove = (
    dx: number,
    dy: number,
    isDragEnd = false,
  ) => {
    // Prevent multiple calls for the same drag end
    if (isAlreadyMovingRef.current) return;

    if (!selectedNodeIds.length && !selectedLinkIds.length) return;
    if (dx === 0 && dy === 0) return;

    // Lock movement if this is drag end
    if (isDragEnd) {
      isAlreadyMovingRef.current = true;

      // Unlock after a short tick (next frame)
      requestAnimationFrame(() => {
        isAlreadyMovingRef.current = false;
      });
    }

    //move nodes
    const updatedNodes = diagram.nodes.map((node) =>
      node.id && (selectedNodeIds ?? []).includes(node.id)
        ? { ...node, x: node.x + dx, y: node.y + dy }
        : node,
    );

    // Move links
    const updatedLinks = diagram.links.map((link) => {
      const isLinkSelected = link.id
        ? selectedLinkIds.includes(link.id)
        : false;

      const isConnectedToSelectedNode = selectedNodeIds.some((nodeId) => {
        const endpoints: LinkEndpoint[] = Array.isArray(link.endpoints)
          ? link.endpoints
          : link.endpoints
            ? [link.endpoints]
            : [];

        return endpoints.some((ep) => ep.node === nodeId);
      });

      if (!isLinkSelected && !isConnectedToSelectedNode) return link;

      return {
        ...link,
        points: link.points.map((v, i) => (i % 2 === 0 ? v + dx : v + dy)),
      };
    });

    onSave?.(
      { ...diagram, nodes: updatedNodes, links: updatedLinks },
      isDragEnd,
    );
  };

  // Sort nodes and links by zIndex before rendering
  const sortedElements = useMemo(() => {
    // Tag each node with its type and z-index for unified sorting
    const nodeElements = diagram.nodes.map((node) => ({
      type: "node" as const,
      data: node,
      z: node.zIndex ?? 0,
    }));

    // Tag each link with its type and z-index for unified sorting
    const linkElements = diagram.links.map((link) => ({
      type: "link" as const,
      data: link,
      z: link.zIndex ?? 0,
    }));

    // Merge nodes and links into a single array, then sort by z ascending.
    // Lower z = rendered first (bottom), higher z = rendered last (top).
    // This ensures a node with zIndex 20 always appears above a link with zIndex 10,
    // regardless of which array they originally came from.
    return [...nodeElements, ...linkElements].sort(
      (current, next) => current.z - next.z,
    );
  }, [diagram.nodes, diagram.links]);

  return (
    <div
      ref={containerRef}
      style={{ backgroundColor: diagram?.style?.fill || "#f8fafc" }}
      className={`flex-1 min-h-0 w-full`}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => handleDrop(e, stageRef, diagram, onSave)}
    >
      <Stage
        draggable={isCtrlPressed}
        ref={stageRef}
        className={`${isCtrlPressed ? `cursor-grabbing` : ``} border overflow-hidden`}
        width={stageSize.width}
        height={stageSize.height}
        onWheel={(e) => handleWheelZoom(e)}
        onMouseDown={handleStageMouseDown}
        onMouseMove={(e) => {
          // update selection rectangle
          handleStageMouseMove();
        }}
        onMouseUp={(e) =>
          handleStageMouseUp({
            e,
            stageRef,
            selectionRectRef,
            diagram,
            setSelectionBox,
            setSelectedNodeIds,
            setSelectedLinkIds,
          })
        }
      >
        {/*
          ── Layer order  ──────────────────────────────────────
           Background image  (listening=false)
           Grid              (listening=false, driven by gridBg)
           Nodes + Links     (interactive)
           Transformer       (interactive)
           Selection + Snap  (listening=false)

          Background COLOR is CSS on the container div — zero Konva cost,
          immune to stage zoom/pan transforms.
        */}
        {/* ── 1. Background Image ─────────────────────────────────────────── */}
        {imageBg?.enabled && bgImage && (
          <Layer listening={false}>
            <Image
              image={bgImage}
              x={imageBg.x ?? 0}
              y={imageBg.y ?? 0}
              width={imageBg.width ?? stageSize.width}
              height={imageBg.height ?? stageSize.height}
              opacity={imageBg.opacity ?? 0.8}
              scaleX={imageBg.scale ?? 1}
              scaleY={imageBg.scale ?? 1}
            />
          </Layer>
        )}

        {/* ── 2. Grid ─────────────────────────────────────────────────────── */}
        {gridBg?.enabled && (
          <GridComponent
            stageRef={stageRef}
            gridSize={gridBg?.gridSize ?? 30}
            stroke={
              gridBg?.color ?? (theme === "light" ? "#cccccc" : "#8b8a8aff")
            }
            strokeWidth={theme === "light" ? 0.2 : 0.05}
          />
        )}

        <Layer>
          {/* Draw nodes and links */}
          {sortedElements.map((el) => {
            if (el.type === "node") {
              return (
                <Nodes
                  key={el.data.id}
                  diagram={diagram}
                  node={el.data}
                  selectedNodeIds={selectedNodeIds}
                  selectedLinkIds={selectedLinkIds}
                  handleNodeClick={handleNodeClick}
                  onSave={onSave}
                  handleSelectedComponentMove={handleSelectedComponentMove}
                  editingPolygonId={editingPolygonId}
                  setEditingPolygonId={setEditingPolygonId}
                  images={{ waterMeter: img }}
                />
              );
            }

            return (
              <Links
                diagram={diagram}
                key={el.data.id}
                link={el.data}
                handleLinkClick={handleLinkClick}
                selectedLinkIds={selectedLinkIds}
                selectedNodeIds={selectedNodeIds}
                handleAddLinkPoint={handleAddLinkPoint}
                handleLinkPointMove={handleLinkPointMove}
                handleLinkPointEnd={handleLinkPointEnd}
                handleSelectedComponentMove={handleSelectedComponentMove}
                onSave={onSave}
              />
            );
          })}
        </Layer>
        {/* Transformer Layer for selected items */}
        <Layer>
          {/* Transformer for selected items */}
          {!isZoomingRef.current && (
            <Transformer
              ref={transformerRef}
              rotateEnabled={!isMultiOrLinkSelected}
              enabledAnchors={
                isMultiOrLinkSelected || isSelectedNodeFittings
                  ? []
                  : isSelectedNodeCircle
                    ? ["top-left", "top-right", "bottom-left", "bottom-right"] // only corners for circle
                    : [
                        "top-left",
                        "top-center",
                        "top-right",
                        "middle-left",
                        "middle-right",
                        "bottom-left",
                        "bottom-center",
                        "bottom-right",
                      ]
              }
              onTransform={(e) => {
                selectedNodeIds.forEach((id) => {
                  const node = diagram.nodes.find((n) => n.id === id);
                  if (node?.resizable === false) {
                    e.target.scaleX(1);
                    e.target.scaleY(1);
                  }
                });
              }}
              onTransformEnd={(e) => {
                const node = stageRef.current?.findOne(
                  `#${selectedNodeIds[0]}`,
                );

                if (node && selectedNodeIds.length === 1) {
                  const diagramNode = diagram.nodes.find(
                    (n) => n.id === selectedNodeIds[0],
                  );
                  if (diagramNode) {
                    transformerHandler(node, diagramNode, (updatedNode) => {
                      const updatedNodes = diagram.nodes.map((n) =>
                        n.id === updatedNode.id ? updatedNode : n,
                      );

                      const updatedDiagram = updateLinksAfterTransform(
                        { ...diagram, nodes: updatedNodes },
                        updatedNode.id!,
                      );

                      onSave(updatedDiagram, true);
                    });
                  }
                }
              }}
            />
          )}
        </Layer>
        {/* Selection and Snap Highlight Layer */}
        <Layer listening={false}>
          <Rect
            ref={selectionRectRef}
            fill="rgba(0,0,255,0.2)"
            {...selectionBox}
          />

          {snapHighlight && (
            <Circle
              x={snapHighlight.x}
              y={snapHighlight.y}
              radius={8}
              fill="rgba(0,255,0,0.3)"
              stroke="green"
              strokeWidth={0.5}
              listening={false} // prevents blocking interactions
            />
          )}
        </Layer>
      </Stage>

      {/* Floating polygon edit hint — HTML overlay, not Konva */}
      {(editingPolygonId ||
        selectedNodes.some((n) => n.type === "polygon")) && (
        <div
          style={{
            position: "absolute",
            bottom: 20,
            right: 20,
            zIndex: 50,
            pointerEvents: "none",
          }}
          className="rounded-md border border-blue-200 dark:border-blue-800 
               bg-white/90 dark:bg-blue-950/90 backdrop-blur-md 
               shadow-lg px-4 py-3 w-[220px]"
        >
          {/* Title */}
          <div className="text-[11px] flex items-center justify-between font-semibold text-blue-600 dark:text-blue-300 mb-2 tracking-wide uppercase">
            Polygon Edit Mode
            <Info className="size-3" />
          </div>

          {/* Hint list */}
          <div className="flex flex-col gap-2 text-[12px] text-muted-foreground dark:text-blue-200">
            <div className="flex items-center justify-between">
              <span>Add point</span>
              <kbd className="w-20 px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-900 border border-blue-300 dark:border-blue-700 text-[10px] font-mono">
                Click edge
              </kbd>
            </div>

            <div className="flex items-center justify-between">
              <span>Delete point</span>
              <kbd className="w-20 px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-900 border border-blue-300 dark:border-blue-700 text-[10px] font-mono">
                Right-click
              </kbd>
            </div>

            <div className="flex items-center justify-between">
              <span>Exit edit</span>
              <kbd className="w-20 px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-900 border border-blue-300 dark:border-blue-700 text-[10px] font-mono">
                Double click
              </kbd>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
