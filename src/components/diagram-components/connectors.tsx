import { Group, Line, Circle, Text, Arrow } from "react-konva";
import Konva from "konva";
import { useEffect, useRef, useState } from "react";
import { getLinkAngle, getLinkMidPoint } from "@/lib/helper";
import type { DiagramData, DiagramLink } from "@/types/diagramTypes";
import { useTheme } from "../providers/theme-provider";
import { moveLinkByDelta } from "@/lib/handlers/moveLinkByDelta";
import { FlowArrows } from "./custom-elements";
import { useSelectLink } from "@/store/useSelectLink";

interface LinkElementProps {
  diagram: DiagramData;
  link: DiagramLink;
  handleLinkClick: (id: string, node: DiagramLink, e?: MouseEvent) => void;
  selectedLinkIds: string[];
  selectedNodeIds: string[];
  handleAddLinkPoint: (
    linkId: string,
    e: Konva.KonvaEventObject<MouseEvent>,
  ) => void;
  handleLinkPointMove: (linkId: string, pointIndex: number, e: any) => void;
  handleLinkPointEnd: (linkId: string, pointIndex: number, e: any) => void;

  handleSelectedComponentMove: (
    dx: number,
    dy: number,
    isDragEnd: boolean,
  ) => void;
  onSave: (diagram: DiagramData, isDragEnd?: boolean) => void;
}

/**
 * Returns a Konva group representing a link with draggable handles
 */
export const Links = ({
  diagram,
  link,
  handleLinkClick,
  selectedLinkIds,
  selectedNodeIds,
  handleAddLinkPoint,
  handleLinkPointMove,
  handleLinkPointEnd,
  handleSelectedComponentMove,
  onSave,
}: LinkElementProps) => {
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [hoverPoint, setHoverPoint] = useState<{ x: number; y: number } | null>(
    null,
  );

  const lineRef = useRef<any>(null);

  const diagramAnimationEnabled = diagram?.style?.animation?.enabled;
  const diagramAnimationSpeed = diagram?.style?.animation?.speed;

  const linkAnimationEnabled = link.style?.animated;
  const linkAnimationSpeed = link.style?.animationSpeed;

  useEffect(() => {
    if (!lineRef.current || !(diagramAnimationEnabled || linkAnimationEnabled))
      return;

    let animId: number;
    let offset = 0;

    const speed = linkAnimationSpeed ?? diagramAnimationSpeed ?? 0.5;

    const animate = () => {
      offset -= speed;
      if (lineRef.current) {
        lineRef.current.dashOffset(offset);
        lineRef.current.getLayer()?.batchDraw();
      }
      animId = requestAnimationFrame(animate);
    };

    if (speed > 0) animate();

    return () => cancelAnimationFrame(animId);
  }, [
    diagramAnimationEnabled,
    diagramAnimationSpeed,
    linkAnimationEnabled,
    linkAnimationSpeed,
  ]);

  const endpoints = Array.isArray(link.endpoints)
    ? link.endpoints
    : link.endpoints
      ? [link.endpoints]
      : [];

  const isConnected =
    endpoints.some((ep) => ep.role === "from") &&
    endpoints.some((ep) => ep.role === "to");

  const { theme } = useTheme();
  const mid = getLinkMidPoint(link.points);
  const angle = getLinkAngle(link.points);

  const isNearExistingPoint = (
    x: number,
    y: number,
    points: number[],
    threshold = 8,
  ) => {
    for (let i = 0; i < points.length; i += 2) {
      const px = points[i];
      const py = points[i + 1];
      if (Math.hypot(x - px, y - py) <= threshold) {
        return true;
      }
    }
    return false;
  };

  // Helper to find closest point on line for hover
  const getClosestPointOnLine = (x: number, y: number) => {
    let minDist = Infinity;
    let closest = { x, y };

    for (let i = 0; i < link.points.length - 2; i += 2) {
      const x1 = link.points[i];
      const y1 = link.points[i + 1];
      const x2 = link.points[i + 2];
      const y2 = link.points[i + 3];

      const dx = x2 - x1;
      const dy = y2 - y1;
      const lengthSq = dx * dx + dy * dy;

      const t = Math.max(
        0,
        Math.min(1, ((x - x1) * dx + (y - y1) * dy) / lengthSq),
      );
      const projX = x1 + t * dx;
      const projY = y1 + t * dy;

      const dist = Math.hypot(x - projX, y - projY);
      if (dist < minDist) {
        minDist = dist;
        closest = { x: projX, y: projY };
      }
    }
    return closest;
  };
  const { selectedLinks } = useSelectLink();
  const isLinkIdSelected = link.id ? selectedLinkIds.includes(link.id) : false;
  const isLinkSelected = link.id
    ? selectedLinks.some((n) => {
        return n.id === link.id;
      })
    : false;

  const getDashFromLineType = (lineType?: string) => {
    switch (lineType) {
      case "dashed":
        return [12, 8];
      case "dotted":
        return [1, 10];
      case "solid":
      default:
        return [];
    }
  };

  // Set dash pattern based on type
  const baseDash = getDashFromLineType(link.style?.lineType);

  const isAnimated = linkAnimationEnabled || diagramAnimationEnabled;

  const dashPattern = isAnimated
    ? baseDash.length
      ? baseDash
      : [10, 10] // fallback for solid
    : baseDash;

  return (
    <Group
      id={`link-${link.id}`}
      name="link"
      key={link.id}
      draggable={(!isConnected && !isDragging) || selectedLinkIds.length > 0} // -> Temp disable dragging of links
      onDragStart={(e) => {
        const stage = e.target.getStage();
        if (!stage) return;
        stage.container().style.cursor = "grabbing";
      }}
      onDragEnd={(e) => {
        const stage = e.target.getStage();
        if (!stage) return;
        stage.container().style.cursor = "default";

        const group = e.target;
        const dx = group.x();
        const dy = group.y();

        if (dx === 0 && dy === 0) return; // prevent unnecessary save

        if (
          isLinkIdSelected &&
          selectedLinkIds.length > 0 &&
          selectedNodeIds.length > 0
        ) {
          if (link.id === selectedLinkIds[0]) {
            handleSelectedComponentMove(dx, dy, true);
          }

          group.position({ x: 0, y: 0 }); // reset visual offset
          group.getLayer()?.batchDraw();
          return;
        }

        // Move single entire link by a delta (dx, dy) when the link body is dragged
        if (link.id) {
          onSave(moveLinkByDelta(diagram, link.id, dx, dy), true);
        }

        group.position({ x: 0, y: 0 }); // reset visual offset
        group.getLayer()?.batchDraw();
      }}
      onMouseMove={(e) => {
        const stage = e.target.getStage();
        if (!stage) return;

        const pos = stage.getRelativePointerPosition();
        if (!pos) return;

        if (isNearExistingPoint(pos.x, pos.y, link.points)) {
          setHoverPoint(null);
          return;
        }

        setHoverPoint(getClosestPointOnLine(pos.x, pos.y));
      }}
      onMouseEnter={() => setHoverPoint(null)}
      onMouseLeave={() => setHoverPoint(null)}
      onDblClick={(e) => {
        if (!link.id) return;
        handleAddLinkPoint(link.id, e);
      }}
      onClick={(e) => {
        e.cancelBubble = true;
        if (!link.id) return;

        handleLinkClick(link.id, link, e.evt);

        if ("setAttr" in e.target) {
          (e.target as Konva.Node).setAttr("isSelected", true);
        }
      }}
    >
      {/* Base dark line */}
      <Line
        points={link.points}
        stroke="#555555"
        strokeWidth={8}
        lineCap="square"
        lineJoin="round"
      />
      {/* Foreground line */}
      <Line
        ref={lineRef}
        dash={dashPattern}
        points={link.points}
        stroke={link.style?.stroke ?? "#238ef8"}
        strokeWidth={6}
        lineCap={link.style?.lineType === "dotted" ? "round" : "square"}
        lineJoin="round"
        onMouseEnter={(e) => {
          const stage = e.target.getStage();
          if (stage) {
            stage.container().style.cursor = "pointer";
          }
        }}
        onMouseLeave={(e) => {
          const stage = e.target.getStage();
          if (stage) {
            stage.container().style.cursor = "default";
          }
        }}
      />
      {/* Selection highlight */}
      {(isLinkIdSelected || isLinkSelected) && (
        <FlowArrows points={link.points} />
      )}

      {/* Draggable handle points */}
      {link.points.map((_: number, index: number) => {
        if (index % 2 !== 0) return null; // Only use x coordinates for pairing
        const x = link.points[index];
        const y = link.points[index + 1];

        return (
          <Circle
            key={index}
            visible={isLinkIdSelected}
            x={x}
            y={y}
            radius={5}
            fill="#f6f9fc"
            stroke="#0d9df1"
            strokeWidth={1.5}
            draggable
            onDragStart={(e) => {
              e.cancelBubble = true;
              setIsDragging(true);
              const stage = e.target.getStage();
              if (!stage) return;

              stage.container().style.cursor = "move";
            }}
            onDragMove={(e) => {
              e.cancelBubble = true;
              if (!link.id) return;

              handleLinkPointMove(link.id, index, e);
            }}
            onDragEnd={(e) => {
              e.cancelBubble = true;
              if (!link.id) return;

              handleLinkPointEnd(link.id, index, e);
              setIsDragging(false);

              const stage = e.target.getStage();
              if (!stage) return;

              stage.container().style.cursor = "default";
            }}
          />
        );
      })}
      {/* Hover preview circle */}
      {hoverPoint && !isDragging && (
        <Circle
          x={hoverPoint.x}
          y={hoverPoint.y}
          radius={6}
          fill="rgba(68, 68, 70, 0.34)"
          listening={false} // doesn't block clicks
        />
      )}
    </Group>
  );
};
