import { Stage, Layer, Image } from "react-konva";
import Konva from "konva";
import useImage from "use-image";
import { useEffect, useMemo, useRef, useState } from "react";

import type { DiagramData } from "@/types/diagramTypes";
import water_meter from "../../assets/water-meter.png";
import { RuntimeElements } from "../diagram-runtime/runtime-elements";
import { RuntimeLinks } from "./runtime-connectors";
import { useDiagramStore } from "@/store/useDiagramStore";
import { useRuntimeZoom } from "@/hooks/user-zoom";
import { handleKeyDown, handleKeyUp } from "@/hooks/use-keyboard-event";
import { getBg } from "@/lib/helper";
import { GridComponent } from "../diagram-editor/Grid";
import { useTheme } from "../providers/theme-provider";

interface Props {
  diagram: DiagramData;
}

export default function DiagramRuntimeCanvas({ diagram }: Props) {
  const { theme } = useTheme();
  // ── Derive background layers from diagram.backgrounds ────────────────────
  const imageBg = getBg(diagram.backgrounds, "image");
  const gridBg = getBg(diagram.backgrounds, "grid");

  // ── Background image — only load when source changes ─────────────────────
  const [bgImage] = useImage(
    imageBg?.enabled && imageBg?.source ? imageBg.source : "",
  );
  const stageRef = useRef<Konva.Stage>(null);
  const setStageRef = useDiagramStore((state) => state.setStageRef);
  const [isCtrlPressed, setIsCtrlPressed] = useState<boolean>(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const [stageSize, setStageSize] = useState({
    width: window.innerWidth,
    height: window.innerHeight,
  });

  const [img] = useImage(water_meter);

  // Optional zoom (read-only)
  const handleWheelZoom = useRuntimeZoom(stageRef, isCtrlPressed);

  useEffect(() => {
    if (stageRef.current) setStageRef(stageRef);
  }, [setStageRef]);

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

  useEffect(() => {
    const keyDownListener = (e: KeyboardEvent) =>
      handleKeyDown(
        e,
        diagram,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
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
  }, [diagram]);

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
    <div ref={containerRef} className="flex-1 min-h-0 w-full">
      <Stage
        className={`${isCtrlPressed ? `cursor-grabbing` : ``} border overflow-hidden`}
        ref={stageRef}
        width={stageSize.width}
        height={stageSize.height}
        onWheel={handleWheelZoom}
        draggable={isCtrlPressed}
      >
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

        {/* Zones Layer */}
        <Layer>
          {diagram.nodes
            .filter((node) => node.type === "zone")
            .map((node) => (
              <RuntimeElements
                key={node.id}
                node={node}
                images={{ waterMeter: img }}
              />
            ))}
        </Layer>
        <Layer>
          {/* Draw nodes and links */}
          {sortedElements.map((el) => {
            if (el.type === "node") {
              return (
                <RuntimeElements
                  key={el.data.id}
                  node={el.data}
                  diagram={diagram}
                  images={{ waterMeter: img }}
                />
              );
            }

            return (
              <RuntimeLinks
                key={el.data.id}
                link={el.data}
                diagram={diagram}
                type={el.data.type === "line" ? "water" : "current"}
              />
            );
          })}
        </Layer>
      </Stage>
    </div>
  );
}
