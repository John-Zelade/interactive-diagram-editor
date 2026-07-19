import type { DiagramData, DiagramNode, Droplet } from "@/types/diagramTypes";
import { useEffect, useRef, useState, type FC } from "react";
import {
  Group,
  Line,
  Rect,
  Ellipse,
  Circle,
  Text,
  Arrow,
  Path,
} from "react-konva";

import Konva from "konva";

interface FlowArrowsProps {
  points: number[]; // The points of the line
  color?: string; // Arrow color
  arrowSize?: number; // Arrowhead size
  spacing?: number; // Distance between small arrows
  strokeWidth?: number; // Thickness of the arrow line
  tailLength?: number; // Length of arrow tail
}

interface SprinklerNodeProps {
  width: number;
  height: number;
  node: any;
  diagram: any;
  onSave: (diagram: any) => void;
  theme: "dark" | "light";
  updateLabelPosition: (
    diagram: any,
    nodeId: string,
    labelIndex: number,
    offsetX: number,
    offsetY: number,
  ) => void;
}

export const FlowArrows: FC<FlowArrowsProps> = ({
  points,
  color = "#fff",
  arrowSize = 6,
  spacing = 20,
  strokeWidth = 2,
  tailLength = 6,
}) => {
  const arrows = [];

  for (let i = 0; i < points.length - 2; i += 2) {
    const x1 = points[i];
    const y1 = points[i + 1];
    const x2 = points[i + 2];
    const y2 = points[i + 3];

    const dx = x2 - x1;
    const dy = y2 - y1;
    const segmentLength = Math.sqrt(dx * dx + dy * dy);

    const count = Math.floor(segmentLength / spacing);

    for (let j = 0; j < count; j++) {
      const t = (j + 0.5) / count;
      const px = x1 + dx * t;
      const py = y1 + dy * t;

      // Arrow start point (tail)
      const tailX = px - (dx / segmentLength) * tailLength;
      const tailY = py - (dy / segmentLength) * tailLength;

      // Arrow end point (tip)
      const tipX = px + (dx / segmentLength) * arrowSize;
      const tipY = py + (dy / segmentLength) * arrowSize;

      arrows.push(
        <Arrow
          key={`arrow-${i}-${j}`}
          points={[tailX, tailY, tipX, tipY]}
          stroke={color}
          fill={color}
          strokeWidth={strokeWidth}
          pointerLength={arrowSize}
          pointerWidth={arrowSize / 2}
          lineCap="round"
          lineJoin="miter"
          listening={false}
        />,
      );
    }
  }

  return <>{arrows}</>;
};
export const SprinklerNode = ({
  width = 60,
  height = 60,
  diagram,
  node,
}: {
  width: number;
  height: number;
  diagram?: DiagramData;
  node?: DiagramNode;
}) => {
  const scale = Math.min(width, height) / 60; // Scale based on size
  const centerX = width / 2;
  const offsetY = height * 0.1; // Start from top

  const diagramAnimationEnabled = diagram?.style?.animation?.enabled;
  const nodeAnimationEnabled = node?.style?.animation?.enabled;

  const [droplets, setDroplets] = useState<Droplet[]>([]);

  useEffect(() => {
    if (!diagramAnimationEnabled && !nodeAnimationEnabled) {
      setDroplets([]); // stop and clear droplets
      return;
    }

    const sprayAngles = [-60, -45, -30, -15, 0, 15, 30, 45, 60];

    const createDroplet = () => {
      const angle = sprayAngles[Math.floor(Math.random() * sprayAngles.length)];
      const angleRad = (angle * Math.PI) / 180;
      const velocity = 2 + Math.random() * 1.5;

      return {
        id: Math.random(),
        x: 30,
        y: 42,
        vx: Math.sin(angleRad) * velocity,
        vy: -Math.abs(Math.cos(angleRad)) * velocity,
        life: 0,
        maxLife: 60 + Math.random() * 40,
        radius: 2 + Math.random() * 1.5,
      };
    };

    const interval = setInterval(() => {
      setDroplets((prev) => {
        const updated = prev
          .map((d) => ({
            ...d,
            x: d.x + d.vx,
            y: d.y + d.vy,
            vy: d.vy + 0.15, // Gravity
            life: d.life + 1,
          }))
          .filter((d) => d.life < d.maxLife && d.y < 120);

        // Add new droplets
        if (Math.random() < 0.4) {
          updated.push(createDroplet());
        }

        return updated;
      });
    }, 16);

    return () => clearInterval(interval);
  }, [diagramAnimationEnabled, nodeAnimationEnabled]);

  return (
    <Group
      x={centerX}
      y={offsetY}
      scaleX={scale}
      scaleY={scale}
      offsetX={30}
      offsetY={0}
    >
      {/* Top horizontal bar */}
      <Path data="M 5 5 L 55 5 L 55 12 L 5 12 Z" fill="black" />

      {/* Left angled support */}
      <Path
        data="M 15 12 L 15 25 L 22 32 L 25 32 L 25 25 L 18 18 L 18 12 Z"
        fill="black"
      />

      {/* Right angled support */}
      <Path
        data="M 45 12 L 45 25 L 38 32 L 35 32 L 35 25 L 42 18 L 42 12 Z"
        fill="black"
      />

      {/* Center vertical pipe */}
      <Path data="M 26 25 L 34 25 L 34 40 L 26 40 Z" fill="black" />

      {/* Bottom horizontal piece */}
      <Path data="M 22 35 L 38 35 L 38 42 L 22 42 Z" fill="black" />

      {/* Animated water droplets */}
      {droplets.map((d) => {
        const opacity = Math.max(0, 1 - d.life / d.maxLife);
        return (
          <Circle
            key={d.id}
            x={d.x}
            y={d.y}
            radius={d.radius}
            fill="#4A90E2"
            opacity={opacity}
          />
        );
      })}

      {/* Water droplets - arranged in arc pattern */}
      {/* Top row - 3 droplets */}
      <Circle x={10} y={52} radius={3} fill="black" />
      <Circle x={30} y={50} radius={3} fill="black" />
      <Circle x={50} y={52} radius={3} fill="black" />

      {/* Middle row - 3 droplets */}
      <Circle x={5} y={62} radius={3} fill="black" />
      <Circle x={30} y={58} radius={3} fill="black" />
      <Circle x={55} y={62} radius={3} fill="black" />
    </Group>
  );
};

export const PolygonNode = ({
  diagram,
  node,
  commonProps,
  theme,
  width,
  height,
  isEditing,
  onToggleEdit,
  onSave,
  updateLabelPosition,
}: {
  diagram: DiagramData;
  node: DiagramNode;
  commonProps: any;
  theme: string;
  width: number;
  height: number;
  isEditing: boolean;
  onToggleEdit: () => void;
  onSave: (diagram: DiagramData, isDragEnd?: boolean) => void;
  updateLabelPosition: (
    diagram: DiagramData,
    nodeId: string,
    labelIndex: number,
    offsetX: number,
    offsetY: number,
    onSave: (data: DiagramData, isDragEnd?: boolean) => void,
  ) => void;
}) => {
  const pts = node.polygonPoints ?? [];
  if (pts.length < 3) return null;

  const flatPoints = pts.flatMap((p) => [p.x, p.y]);

  const handleLineClick = (e: Konva.KonvaEventObject<MouseEvent>) => {
    if (!isEditing) return;
    e.cancelBubble = true;

    const stage = e.target.getStage();
    if (!stage) return;

    const group = e.target.getParent();
    const transform = group?.getAbsoluteTransform().copy();
    transform?.invert();
    const absPos = stage.getPointerPosition();
    if (!absPos) return;
    const localPos = transform?.point(absPos) ?? absPos;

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
                ((localPos.x - a.x) * dx + (localPos.y - a.y) * dy) / lenSq,
              ),
            );
      const dist = Math.hypot(
        localPos.x - (a.x + t * dx),
        localPos.y - (a.y + t * dy),
      );
      if (dist < minDist) {
        minDist = dist;
        insertIndex = i + 1;
      }
    }

    const newPts = [...pts];
    newPts.splice(insertIndex, 0, { x: localPos.x, y: localPos.y });
    onSave(
      {
        ...diagram,
        nodes: diagram.nodes.map((n) =>
          n.id === node.id ? { ...n, polygonPoints: newPts } : n,
        ),
      },
      true,
    );
  };

  const handlePointRightClick = (
    e: Konva.KonvaEventObject<MouseEvent>,
    index: number,
  ) => {
    e.cancelBubble = true;
    e.evt.preventDefault();
    if (pts.length <= 3) return;
    const newPts = pts.filter((_, idx) => idx !== index);
    onSave(
      {
        ...diagram,
        nodes: diagram.nodes.map((n) =>
          n.id === node.id ? { ...n, polygonPoints: newPts } : n,
        ),
      },
      true,
    );
  };

  return (
    <Group {...commonProps}>
      {/* Fat invisible hit area for adding points */}
      {isEditing && (
        <Line
          points={flatPoints}
          closed
          stroke="transparent"
          strokeWidth={12}
          fill="transparent"
          onClick={handleLineClick}
          onMouseEnter={(e) => {
            const stage = e.target.getStage();
            if (stage) stage.container().style.cursor = "crosshair";
          }}
          onMouseLeave={(e) => {
            const stage = e.target.getStage();
            if (stage) stage.container().style.cursor = "default";
          }}
        />
      )}

      {/* Visible shape */}
      <Line
        points={flatPoints}
        closed
        fill={node.style?.fill || "lightblue"}
        stroke={isEditing ? "#0d9df1" : node.style?.stroke || "blue"}
        strokeWidth={node.style?.strokeWidth ?? 0.5}
        opacity={node.style?.opacity ?? 1}
        onDblClick={onToggleEdit}
      />

      {/* Vertex handles */}
      {isEditing &&
        pts.map((pt, i) => (
          <Group key={`handle-${i}`}>
            <Circle
              x={pt.x}
              y={pt.y}
              radius={2}
              fill="#f6f9fc"
              stroke="#0d9df1"
              strokeWidth={0.5}
              draggable
              onDragStart={(e) => {
                e.cancelBubble = true;
              }}
              onDragMove={(e) => {
                e.cancelBubble = true;
                const updatedPts = pts.map((p, idx) =>
                  idx === i ? { x: e.target.x(), y: e.target.y() } : p,
                );
                onSave(
                  {
                    ...diagram,
                    nodes: diagram.nodes.map((n) =>
                      n.id === node.id
                        ? { ...n, polygonPoints: updatedPts }
                        : n,
                    ),
                  },
                  false,
                );
              }}
              onDragEnd={(e) => {
                e.cancelBubble = true;
                const updatedPts = pts.map((p, idx) =>
                  idx === i ? { x: e.target.x(), y: e.target.y() } : p,
                );
                onSave(
                  {
                    ...diagram,
                    nodes: diagram.nodes.map((n) =>
                      n.id === node.id
                        ? { ...n, polygonPoints: updatedPts }
                        : n,
                    ),
                  },
                  true,
                );
              }}
              onContextMenu={(e) => handlePointRightClick(e, i)}
              onMouseEnter={(e) => {
                const stage = e.target.getStage();
                if (stage)
                  stage.container().style.cursor =
                    pts.length > 3 ? "context-menu" : "move";
              }}
              onMouseLeave={(e) => {
                const stage = e.target.getStage();
                if (stage) stage.container().style.cursor = "default";
              }}
            />
          </Group>
        ))}

      {/* Labels */}
      {node.label?.map((lbl, index) => (
        <Text
          key={`${node.id}-label-${index}`}
          x={lbl.offsetX ?? width / 2}
          y={lbl.offsetY ?? height + 5 + index * 16}
          offsetX={width / 2}
          rotation={lbl.rotation ?? 0}
          text={lbl.text}
          fontSize={lbl.fontSize ?? 12}
          fill={theme === "dark" ? "white" : "black"}
          align="center"
          draggable
          onDragStart={(e) => {
            e.cancelBubble = true;
          }}
          onDragMove={(e) => {
            e.cancelBubble = true;
          }}
          onDragEnd={(e) => {
            e.cancelBubble = true;
            if (node.id) {
              updateLabelPosition(
                diagram,
                node.id,
                index,
                e.target.x(),
                e.target.y(),
                onSave,
              );
            }
          }}
        />
      ))}
    </Group>
  );
};

export const IsolationValveNode = ({ width = 30, height = 30 }) => {
  const scale = Math.min(width, height) / 60;
  const centerX = width / 2;
  const centerY = height / 2;

  return (
    <Group
      x={centerX}
      y={centerY}
      scaleX={scale}
      scaleY={scale}
      offsetX={30}
      offsetY={30}
    >
      {/* Left Flange (Centered at Y=30) */}
      <Rect x={5} y={15} width={6} height={30} fill="black" cornerRadius={2} />

      {/* Right Flange (Centered at Y=30) */}
      <Rect x={49} y={15} width={6} height={30} fill="black" cornerRadius={2} />

      {/* Main Valve Body with Hump */}
      <Path
        data="M 11 42 L 11 20 L 16 20 L 22 14 L 38 14 L 44 20 L 49 20 L 49 42 Z"
        fill="black"
      />

      {/* Valve Stem (Connecting hump to handwheel) */}
      <Rect x={28} y={10} width={4} height={12} fill="black" />

      {/* Handwheel: Top horizontal bar */}
      <Rect x={10} y={4} width={40} height={4} fill="black" cornerRadius={2} />

      {/* Handwheel: Trapezoid/V-Support outline */}
      <Path
        data="M 16 8 L 24 15 L 36 15 L 44 8"
        stroke="black"
        strokeWidth={3}
        lineJoin="round"
        lineCap="round"
      />
    </Group>
  );
};
export const ControlValveNode = ({ width = 30, height = 30 }) => {
  const scale = Math.min(width, height) / 60;
  const centerX = width / 2;
  const centerY = height / 2;

  // Professional industrial colors
  const actuatorColor = "#3d3d3d"; // Lighter blue
  const bodyColor = "#171717"; // Deeper industrial blue

  return (
    <Group
      x={centerX}
      y={centerY}
      scaleX={scale}
      scaleY={scale}
      offsetX={30}
      offsetY={30}
    >
      {/* Actuator Assembly - Precisely Adjusted Vertical Stack */}

      {/* Handwheel Top bar - Moved further up to for better visual spacing */}
      <Rect
        x={10}
        y={-20}
        width={40}
        height={4}
        fill={actuatorColor}
        cornerRadius={2}
      />

      {/* Trapezoid V-Support - Recalculated to bridge from to y=-6 */}
      <Path
        data="M 16 -16 L 24 -6 L 36 -6 L 44 -16"
        stroke={actuatorColor}
        strokeWidth={3}
        lineJoin="round"
        lineCap="round"
      />

      {/* Mounting Flange Assembly - Re-aligned below the V-support */}
      <Rect x={20} y={-6} width={20} height={3} fill={actuatorColor} />
      <Rect
        x={18}
        y={-3}
        width={24}
        height={4}
        fill={actuatorColor}
        cornerRadius={1}
      />

      {/* Stem Connector - Lengthened to bridge from actuator (y=1) to the hump peak (y=14) */}
      <Rect x={27} y={1} width={6} height={13} fill={actuatorColor} />

      {/* Valve Body Assembly */}
      {/* Left Flange (Stationary at y=15) */}
      <Rect
        x={5}
        y={15}
        width={6}
        height={30}
        fill={bodyColor}
        cornerRadius={2}
      />

      {/* Right Flange (Stationary at y=15) */}
      <Rect
        x={49}
        y={15}
        width={6}
        height={30}
        fill={bodyColor}
        cornerRadius={2}
      />

      {/* Main Body - Featuring the STEEP Hump rising to y=14 */}
      <Path
        data="M 11 42 L 11 20 L 16 20 L 22 14 L 38 14 L 44 20 L 49 20 L 49 42 Z"
        fill={bodyColor}
      />
    </Group>
  );
};

export const WaterPumpNode = ({ width = 30, height = 30 }) => {
  const armLength = width; // horizontal pipe length
  const pipeWidth = height * 0.2; // thickness of the pipe
  const flangeSize = 1;

  const pipeGradient = {
    fillPriority: "linear-gradient" as const,
    fillLinearGradientStartPoint: { x: 0, y: -pipeWidth / 2 },
    fillLinearGradientEndPoint: { x: 0, y: pipeWidth / 2 },
    fillLinearGradientColorStops: [0, "#333", 0.5, "#999", 1, "#333"],
  };

  return (
    <Group>
      {/* Horizontal Main Body */}
      <Rect
        x={0}
        y={(height - pipeWidth) / 2 - 2} // vertically centered
        width={armLength}
        height={(pipeWidth as number) + 4}
        {...pipeGradient}
        stroke="#222"
        strokeWidth={0.5}
      />

      {/*Center Joint*/}
      <Rect
        x={(width - pipeWidth) / 2 - 1.5}
        y={(height - pipeWidth) / 2 - 2.5}
        width={width / 2 - pipeWidth / 2 - 3}
        height={1}
        fill="#999"
      />

      {/* Turbine/Impeller Icon on top of top flange */}
      {/* Turbine/Impeller Icon on top of top flange */}
      <Group x={width / 2} y={height / 2 - 20}>
        {(() => {
          const turbineSize = 16; // Adjust this variable to change the size
          const outerRadius = turbineSize;
          const innerRadius = turbineSize * 0.3;
          const bladeInnerRadius = turbineSize * 0.3;
          const bladeOuterRadius = turbineSize * 0.85;

          return (
            <>
              {/* Outer circle with fill */}
              <Circle x={0} y={0} radius={outerRadius} fill="#2d2d2d" />

              {/* Inner circle (the white/light area) */}
              <Circle x={0} y={0} radius={outerRadius * 0.88} fill="#f5f5f5" />

              {/* Center hub circle */}
              <Circle x={0} y={0} radius={innerRadius} fill="#2d2d2d" />

              {/* Turbine blades - 6 solid curved blades */}
              {[0, 60, 120, 180, 240, 300].map((angle, i) => {
                const rad = (angle * Math.PI) / 180;

                // Blade shape points
                const innerX = Math.cos(rad) * bladeInnerRadius;
                const innerY = Math.sin(rad) * bladeInnerRadius;
                const outerX = Math.cos(rad) * bladeOuterRadius;
                const outerY = Math.sin(rad) * bladeOuterRadius;

                // Blade width at inner and outer
                const widthAngle = 15; // degrees
                const innerWidthRad = ((angle - widthAngle) * Math.PI) / 180;
                const outerWidthRad = ((angle + widthAngle) * Math.PI) / 180;

                const innerX2 = Math.cos(innerWidthRad) * bladeInnerRadius;
                const innerY2 = Math.sin(innerWidthRad) * bladeInnerRadius;
                const outerX2 =
                  Math.cos(outerWidthRad) * (bladeOuterRadius * 0.7);
                const outerY2 =
                  Math.sin(outerWidthRad) * (bladeOuterRadius * 0.7);

                return (
                  <Path
                    key={i}
                    data={`M ${innerX} ${innerY} L ${outerX} ${outerY} L ${outerX2} ${outerY2} L ${innerX2} ${innerY2} Z`}
                    fill="#2d2d2d"
                  />
                );
              })}
            </>
          );
        })()}
      </Group>

      {/* Flanges */}
      {[
        {
          x: -1,
          y: (height - pipeWidth) / 2 - 1,
          w: 4,
          h: (pipeWidth as number) + 2,
        }, // left
        {
          x: armLength - 3,
          y: (height - pipeWidth) / 2 - 1,
          w: 4,
          h: (pipeWidth as number) + 2,
        }, // right
        {
          x: (width - pipeWidth) / 2 - 3,
          y: height / 2 - 5,
          w: pipeWidth + 6,
          h: 0,
        }, // top
      ].map((f, i) => (
        <Rect
          key={i}
          x={f.x as number}
          y={(f.y as number) - 2}
          width={f.w}
          height={(f.h as number) + 4}
          fill="#444"
          stroke="#222"
          strokeWidth={flangeSize / 2}
          cornerRadius={0.5}
        />
      ))}
    </Group>
  );
};

export const LevelTransmitterNode = ({ width = 30, height = 70 }) => {
  const scale = Math.min(width / 5, height / 20);
  const centerX = width / 2;
  const centerY = height / 2;

  return (
    <Group
      x={centerX}
      y={centerY}
      scaleX={scale}
      scaleY={scale}
      offsetX={10}
      offsetY={25}
    >
      {/* Neck / Gland */}
      <Rect x={8.5} y={8} width={3} height={2} fill="#9E9E9E" />
      {/* Transmitter Head */}
      <Circle
        x={10}
        y={5}
        radius={3.5}
        fill="#D32F2F"
        stroke="#8B0000"
        strokeWidth={0.1}
      />
      {/* Screen/label area */}
      <Rect
        x={8}
        y={3.5}
        width={4}
        height={2}
        fill="#B71C1C"
        cornerRadius={0.3}
      />
      {/* LT Label */}
      <Text
        x={10}
        y={4.5}
        text="LT"
        fontSize={1.8}
        fontFamily="Arial"
        fontStyle="bold"
        fill="#FFFFFF"
        align="center"
        verticalAlign="middle"
        offsetX={1.1}
        offsetY={0.7}
      />
      {/* LED Indicator */}
      <Circle x={10} y={6.5} radius={0.4} fill="#4CAF50" opacity={0.9} />
      {/* Mounting Base */}
      <Rect
        x={7}
        y={10}
        width={6}
        height={2.5}
        fill="#D1D1D1"
        cornerRadius={0.4}
        stroke="#9E9E9E"
        strokeWidth={0.4}
      />
      {/* Bolt details */}
      <Circle x={7.8} y={11.2} radius={0.5} fill="#757575" />
      <Circle x={12.2} y={11.2} radius={0.5} fill="#757575" />
      <Rect x={8} y={12.5} width={4} height={0.8} fill="#BDBDBD" />
      {/* Probe Rod */}
      <Rect
        x={9.85}
        y={13.3}
        width={0.25}
        height={32}
        fill="#B0BEC5"
        stroke="#90A4AE"
        strokeWidth={0.4}
      />
      {/* Rod highlight */}
      <Rect
        x={9.6}
        y={13.3}
        width={0.4}
        height={32}
        fill="#CFD8DC"
        opacity={0.6}
      />
      {/* Probe tip */}
      <Path
        data="M 9.3 45.3 L 10.7 45.3 L 10.4 46.2 L 9.6 46.2 Z"
        fill="#757575"
        stroke="#616161"
        strokeWidth={0.3}
      />
    </Group>
  );
};

export const SoilMoistureSensorNode = ({ width = 60, height = 120 }) => {
  const scale = Math.min(width / 40, height / 80);
  const centerX = width / 2;
  const centerY = height / 2;

  return (
    <Group
      x={centerX}
      y={centerY}
      scaleX={scale}
      scaleY={scale}
      offsetX={20}
      offsetY={40}
    >
      {/* Main Enclosure */}
      <Circle
        x={20}
        y={22}
        radius={15}
        fill="#455A64"
        stroke="#263238"
        strokeWidth={1}
      />

      {/* Display/Label Area */}
      <Rect
        x={10}
        y={14}
        width={20}
        height={12}
        fill="#212121"
        cornerRadius={2}
      />
      <Text
        x={20}
        y={20}
        text="SM"
        fontSize={6}
        fontFamily="Arial"
        fontStyle="bold"
        fill="#00E676"
        align="center"
        verticalAlign="middle"
        offsetX={5}
        offsetY={3}
      />

      {/*Mounting/Shoulder Gasket */}
      <Rect
        x={8}
        y={35}
        width={24}
        height={6}
        fill="#78909C"
        cornerRadius={1}
      />
      <Rect x={14} y={41} width={12} height={4} fill="#546E7A" />

      {/* The Fork Probes */}
      {/* Left Probe */}
      <Path
        data="M 14 45 L 18 45 L 18 75 L 16 80 L 14 75 Z"
        fill="linear-gradient(to right, #B0BEC5, #ECEFF1)"
        stroke="#78909C"
        strokeWidth={0.5}
      />
      {/* Right Probe */}
      <Path
        data="M 22 45 L 26 45 L 26 75 L 24 80 L 22 75 Z"
        fill="linear-gradient(to right, #B0BEC5, #ECEFF1)"
        stroke="#78909C"
        strokeWidth={0.5}
      />

      {/* Moisture "Waves" */}
      <Group opacity={0.6}>
        <Path
          data="M 10 55 Q 20 60 30 55"
          stroke="#4FC3F7"
          strokeWidth={1}
          lineCap="round"
        />
        <Path
          data="M 10 65 Q 20 70 30 65"
          stroke="#03A9F4"
          strokeWidth={1}
          lineCap="round"
        />
      </Group>
    </Group>
  );
};
