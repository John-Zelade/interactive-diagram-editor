import type { DiagramData, DiagramNode } from "@/types/diagramTypes";
import {
  Rect,
  Circle,
  Ellipse,
  Group,
  Image,
  Text,
  Path,
  Arrow,
  Line,
  Arc,
} from "react-konva";
import React, { useRef } from "react";
import { useTheme } from "../providers/theme-provider";
import Konva from "konva";
import {
  ControlValveNode,
  IsolationValveNode,
  LevelTransmitterNode,
  PolygonNode,
  SoilMoistureSensorNode,
  SprinklerNode,
  WaterPumpNode,
} from "./custom-runtime-elements";
import { SHAPE_VARIANTS } from "@/types/shapeRegistry";
import { getStrokeDash } from "@/lib/helper";

interface RuntimeElementsProps {
  node: DiagramNode;
  diagram?: DiagramData;
  images?: { waterMeter?: HTMLImageElement | null };
}

export const RuntimeElements = ({
  node,
  diagram,
  images,
}: RuntimeElementsProps) => {
  const { theme } = useTheme();
  //console.log(diagram);

  const textRef = useRef<Konva.Text>(null);

  const width = node.width ?? 60;
  const height = node.height ?? 60;

  /** Runtime base props */
  const baseGroupProps = {
    id: node.id,
    x: node.x + width / 2, // move position to the center
    y: node.y + height / 2,
    rotation: node.rotation ?? 0,
    offsetX: width / 2,
    offsetY: height / 2,
    listening: false,
  };

  switch (node.type) {
    case "meter":
      if (!images?.waterMeter) return null;

      return (
        <Group {...baseGroupProps}>
          <Image image={images.waterMeter} width={width} height={height} />

          {node.label?.map((lbl, index) => (
            <Text
              key={`${node.id}-label-${index}`}
              x={lbl.offsetX ?? width / 2}
              y={lbl.offsetY ?? height + 5 + index * 16}
              offsetX={width / 2}
              text={lbl.text}
              fontSize={lbl.fontSize ?? 12}
              fill={theme === "dark" ? "white" : "black"}
              align="center"
            />
          ))}
        </Group>
      );

    case "motor":
      return (
        <Rect
          {...baseGroupProps}
          width={width}
          height={height}
          fill="purple"
          stroke="indigo"
          strokeWidth={0.5}
        />
      );
    case "arrow":
      return (
        <Group key={node.id} {...baseGroupProps}>
          {/* border arrow */}
          <Arrow
            points={[5, height / 2, width - 6, height / 2]}
            stroke="black"
            fill="black"
            strokeWidth={
              node.style?.strokeWidth ? node.style?.strokeWidth + 3 : 7
            }
            pointerLength={8}
            pointerWidth={12}
            lineJoin="miter"
          />
          <Arrow
            points={[6, height / 2, width - 6, height / 2]}
            stroke={node.style?.stroke || "#238ef8"}
            fill={node.style?.stroke || "#238ef8"}
            strokeWidth={node.style?.strokeWidth ?? 4}
            pointerLength={8}
            pointerWidth={12}
            lineCap="butt" // no rounded ends
            lineJoin="miter" // sharp triangle
          />
        </Group>
      );

    case "triangle": {
      const points = [
        width / 2,
        0, // apex  (top center)
        width,
        height, // bottom right
        0,
        height, // bottom left
      ];
      return (
        <Group key={node.id} {...baseGroupProps}>
          <Line
            points={points}
            closed
            fill={node.style?.fill || "lightblue"}
            stroke={node.style?.stroke || "blue"}
            strokeWidth={node.style?.strokeWidth ?? 0.5}
            opacity={node.style?.opacity ?? 1}
          />

          {node.label?.map((lbl, index) => (
            <Text
              key={`${node.id}-label-${index}`}
              x={lbl.offsetX ?? width / 2}
              y={lbl.offsetY ?? height + 5 + index * 16}
              offsetX={width / 2}
              text={lbl.text}
              fontSize={lbl.fontSize ?? 12}
              fill={theme === "dark" ? "white" : "black"}
              align="center"
            />
          ))}
        </Group>
      );
    }

    case "circle": {
      const variantKey = node.variant ?? "full";
      const variant = SHAPE_VARIANTS[variantKey] ?? SHAPE_VARIANTS["full"];
      const isArc = variant.arcAngle !== undefined;

      return (
        <Group key={node.id} {...baseGroupProps}>
          {/* Group handles positioning and rotation */}
          {isArc ? (
            <Arc
              x={width / 2}
              y={height / 2}
              innerRadius={(variant.innerRadius ?? 0) * (width / 2)}
              outerRadius={width / 2}
              angle={variant.arcAngle!}
              rotation={variant.rotation ?? 0}
              fill={node.style?.fill || "lightblue"}
              stroke={node.style?.stroke}
              strokeWidth={node.style?.strokeWidth ?? 0}
              opacity={node.style?.opacity ?? 1}
            />
          ) : (
            <Circle
              x={width / 2}
              y={height / 2}
              radius={width / 2}
              fill={node.style?.fill || "lightblue"}
              stroke={node.style?.stroke || "blue"}
              strokeWidth={node.style?.strokeWidth ?? 0.5}
              opacity={node.style?.opacity ?? 1}
            />
          )}

          {node.label?.map((lbl, index) => (
            <Text
              key={`${node.id}-label-${index}`}
              x={lbl.offsetX ?? width / 2}
              y={lbl.offsetY ?? height + 5 + index * 16}
              offsetX={width / 2}
              text={lbl.text}
              fontSize={lbl.fontSize ?? 12}
              fill={`${theme === "dark" ? "white" : "black"}`}
              align="center"
            />
          ))}
        </Group>
      );
    }

    case "polygon": {
      return (
        <PolygonNode
          {...baseGroupProps}
          node={node}
          width={width}
          height={height}
        />
      );
    }

    case "ellipse":
      return (
        <Ellipse
          {...baseGroupProps}
          radiusX={width / 2}
          radiusY={height / 2}
          fill="lightblue"
          stroke="blue"
          strokeWidth={0.5}
        />
      );
    case "capsule": {
      const [waveOffset, setWaveOffset] = React.useState(0);
      const [fishOffset, setFishOffset] = React.useState(0);
      const animRef = React.useRef<number>(0);
      const waveSpeed = 0.4;
      const fishSwimSpeed = 0.5;
      React.useEffect(() => {
        const animate = () => {
          setWaveOffset((prev) => prev + waveSpeed);
          setFishOffset((prev) => prev + fishSwimSpeed);
          animRef.current = requestAnimationFrame(animate);
        };
        animRef.current = requestAnimationFrame(animate);
        return () => cancelAnimationFrame(animRef.current);
      }, []);

      // Wave params
      const waveHeight = height / 52;
      const waterLevel = height * 0.3;
      const frequency = 0.005;

      // Wave points
      const points: string[] = [];
      for (let x = 0; x <= width * 2; x++) {
        const y =
          waterLevel +
          waveHeight * Math.sin((x + waveOffset) * frequency * Math.PI * 2);
        if (x <= width) points.push(`${x},${y}`);
      }

      const wavePath = `M0,${height} L${points.join(" ")} L${width},${height} Z`;

      // Fish params
      const fishCount = 3;
      const fishSpacing = width / fishCount;

      const fishYBase = waterLevel + height * 0.25;

      const createFishBodyPath = () => `
              M 0 0
              C 28 -14, 55 -14, 72 0
              C 55 14, 28 14, 0 0
              Z
            `;

      const createFishBellyPath = () => `
              M 6 2
              C 24 8, 44 8, 60 2
              C 44 14, 24 14, 6 2
              Z
            `;

      const createTailPath = () => `
            M 0 0
            C 12 -16, 28 -12, 30 -9
            L 21 1
            L 30 9
            C 28 12, 12 16, 0 0              
            Z
           `;

      const createFinPath = () => `
              M 0 0
              C 8 -6, 16 -6, 22 0
              C 16 4, 8 4, 0 0
              Z
            `;

      return (
        <Group
          {...baseGroupProps}
          clipFunc={(ctx) => {
            ctx.beginPath();
            ctx.moveTo(0, height / 2);
            ctx.arcTo(0, 0, width / 2, 0, height / 2);
            ctx.arcTo(width, 0, width, height / 2, height / 2);
            ctx.arcTo(width, height, width / 2, height, height / 2);
            ctx.arcTo(0, height, 0, height / 2, height / 2);
            ctx.closePath();
          }}
        >
          {/* Water */}
          <Path data={wavePath} fill="lightblue" />

          {/* Fish */}
          {Array.from({ length: fishCount }).map((_, i) => {
            const baseX = ((fishOffset + i * fishSpacing) % (width + 160)) - 80;

            const swimPhase = (fishOffset + i * 90) * 0.045;

            const y = fishYBase + Math.sin(swimPhase) * 10;

            const tailSwing = Math.sin(swimPhase * 2.2) * 14;
            const bodySwing = Math.sin(swimPhase) * 2.5;

            return (
              <Group
                key={i}
                x={baseX}
                y={y}
                rotation={bodySwing}
                scale={{ x: -0.32, y: 0.32 }} // correct direction
              >
                {/* === BODY SHADOW === */}
                <Path
                  data={createFishBodyPath()}
                  fill="#d96c2c"
                  offsetY={0.5}
                  opacity={0.5}
                />

                {/* === BODY === */}
                <Path
                  data={createFishBodyPath()}
                  fillLinearGradientStartPoint={{ x: 0, y: -14 }}
                  fillLinearGradientEndPoint={{ x: 72, y: 14 }}
                  fillLinearGradientColorStops={[
                    0,
                    "#ffb067",
                    0.4,
                    "#ff9f43",
                    1,
                    "#d46b2c",
                  ]}
                />

                {/* === BELLY HIGHLIGHT === */}
                <Path
                  data={createFishBellyPath()}
                  fill="rgba(255,255,255,0.35)"
                />

                {/* === TOP FIN === */}
                <Path
                  data={createFinPath()}
                  x={26}
                  y={-10}
                  rotation={-10}
                  fill="#ff8c3a"
                  opacity={0.8}
                />

                {/* === BOTTOM FIN === */}
                <Path
                  data={createFinPath()}
                  x={42}
                  y={12}
                  rotation={190}
                  fill="#ff8c3a"
                  opacity={0.6}
                />

                {/* === EYE === */}
                <Circle x={18} y={-3} radius={2.8} fill="black" />
                <Circle x={17} y={-4} radius={1} fill="white" opacity={0.8} />

                {/* === TAIL === */}
                <Group x={70} rotation={tailSwing}>
                  <Path
                    data={createTailPath()}
                    fillLinearGradientStartPoint={{ x: 0, y: -16 }}
                    fillLinearGradientEndPoint={{ x: 30, y: 16 }}
                    fillLinearGradientColorStops={[0, "#ff7f2a", 1, "#d45a1a"]}
                  />
                </Group>
              </Group>
            );
          })}

          {/* Capsule outline */}
          <Rect
            width={width}
            height={height}
            cornerRadius={height / 2}
            fill="transparent"
            stroke="blue"
            strokeWidth={1}
          />
        </Group>
      );
    }

    case "tank": {
      const [waveOffset, setWaveOffset] = React.useState(0);

      const animRef = React.useRef<number>(0);
      const waveSpeed = 0.4;
      React.useEffect(() => {
        const animate = () => {
          setWaveOffset((prev) => prev + waveSpeed);

          animRef.current = requestAnimationFrame(animate);
        };
        animRef.current = requestAnimationFrame(animate);
        return () => cancelAnimationFrame(animRef.current);
      }, []);

      // Wave params
      const waveHeight = height / 52;
      const waterLevel = height * 0.3;
      const frequency = 0.005;

      // Wave points
      const points: string[] = [];
      for (let x = 0; x <= width * 2; x++) {
        const y =
          waterLevel +
          waveHeight * Math.sin((x + waveOffset) * frequency * Math.PI * 2);
        if (x <= width) points.push(`${x},${y}`);
      }

      const wavePath = `M0,${height} L${points.join(" ")} L${width},${height} Z`;
      const cornerRadius = Math.max(
        0,
        Math.min(node.style?.cornerRadius ?? 0, Math.min(width, height) / 2),
      );
      return (
        <Group
          {...baseGroupProps}
          clipFunc={(ctx) => {
            ctx.beginPath();
            ctx.roundRect(0, 0, width, height, cornerRadius);
            ctx.closePath();
          }}
        >
          {/* Water */}
          <Path data={wavePath} fill="lightblue" />

          {/* Capsule outline */}
          <Rect
            width={width}
            height={height}
            cornerRadius={cornerRadius}
            fill="transparent"
            stroke="blue"
            strokeWidth={1}
          />
          {node.label?.map((lbl, index) => (
            <Text
              key={`${node.id}-label-${index}`}
              x={lbl.offsetX ?? width / 2}
              y={lbl.offsetY ?? height + 5 + index * 16}
              offsetX={width / 2}
              text={lbl.text}
              fontSize={lbl.fontSize ?? 12}
              fill={`${theme === "dark" ? "white" : "black"}`}
              align="center"
            />
          ))}
        </Group>
      );
    }

    case "cylinder": {
      const ellipseHeight = Math.min(height * 0.25, width * 0.4);

      const [waveOffset, setWaveOffset] = React.useState(0);

      const animRef = React.useRef<number>(0);
      const waveSpeed = 0.4;
      React.useEffect(() => {
        const animate = () => {
          setWaveOffset((prev) => prev + waveSpeed);
          animRef.current = requestAnimationFrame(animate);
        };
        animRef.current = requestAnimationFrame(animate);
        return () => cancelAnimationFrame(animRef.current);
      }, []);

      // Wave params - adjusted for cylinder body
      const waveHeight = height / 52;
      const waterLevel = height * 0.5; // Adjust water level within cylinder body
      const frequency = 0.01;

      // Wave points
      const points: string[] = [];
      for (let x = 0; x <= width * 2; x++) {
        const y =
          waterLevel +
          waveHeight * Math.sin((x + waveOffset) * frequency * Math.PI * 2);
        if (x <= width) points.push(`${x},${y}`);
      }

      const wavePath = `M0,${height - ellipseHeight / 2} L${points.join(" ")} L${width},${height - ellipseHeight / 2} Z`;

      return (
        <Group {...baseGroupProps}>
          {/* Body with clipping for water */}
          <Group
            clipFunc={(ctx) => {
              // Clip to cylinder body only (exclude top and bottom ellipses)
              ctx.beginPath();
              ctx.rect(0, ellipseHeight / 2, width, height - ellipseHeight);
              ctx.closePath();
            }}
          >
            {/* Water wave inside cylinder body */}
            <Path data={wavePath} fill="rgba(135, 206, 250, 0.7)" />
          </Group>
          {/* Body */}
          <Rect
            x={0}
            y={ellipseHeight / 2}
            width={width}
            height={height - ellipseHeight}
            fill="rgba(173, 216, 230, 0.3)"
            stroke="blue"
            strokeWidth={0.5}
          />

          {/* Top */}
          <Ellipse
            x={width / 2}
            y={ellipseHeight / 2}
            radiusX={width / 2}
            radiusY={ellipseHeight / 2}
            fill="rgba(173, 216, 230, 0.98)"
            stroke="blue"
            strokeWidth={0.5}
          />

          {/* Bottom */}
          <Ellipse
            x={width / 2}
            y={height - ellipseHeight / 2}
            radiusX={width / 2}
            radiusY={ellipseHeight / 2}
            fill="rgba(135, 206, 250, 0.98)"
            stroke="blue"
            strokeWidth={0.5}
          />
          {node.label?.map((lbl, index) => (
            <Text
              key={`${node.id}-label-${index}`}
              x={lbl.offsetX ?? width / 2}
              y={lbl.offsetY ?? height + 5 + index * 16}
              offsetX={width / 2}
              text={lbl.text}
              fontSize={lbl.fontSize ?? 12}
              fill={`${theme === "dark" ? "white" : "black"}`}
              align="center"
            />
          ))}
        </Group>
      );
    }

    case "tee": {
      const armLength = width; // horizontal pipe length
      const branchLength = height / 2 - 6; // vertical pipe length
      const pipeWidth = height * 0.2; // thickness of the pipe
      const flangeSize = 1;

      return (
        <Group key={node.id} {...baseGroupProps}>
          {/* Horizontal Main Body */}
          <Rect
            x={0}
            y={(height - pipeWidth) / 2 - 2} // vertically centered
            width={armLength}
            height={(pipeWidth as number) + 4}
            fill={node.style?.fill || "#333"}
            stroke={node.style?.stroke || "#222"}
            strokeWidth={node.style?.strokeWidth ?? 1}
          />

          {/* Vertical Branch */}
          <Rect
            x={(width - pipeWidth) / 2 - 2} // horizontally centered
            y={1}
            width={(pipeWidth as number) + 4}
            height={branchLength}
            fill={node.style?.fill || "#333"}
            stroke={node.style?.stroke || "#222"}
            strokeWidth={node.style?.strokeWidth ?? 1}
          />

          {/*Center Joint*/}
          <Rect
            x={(width - pipeWidth) / 2 - 1.5}
            y={(height - pipeWidth) / 2 - 2.5}
            width={width / 2 - pipeWidth / 2 - 3}
            height={1}
            fill={node.style?.fill || "#333"}
          />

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
            { x: (width - pipeWidth) / 2 - 3, y: 2, w: pipeWidth + 6, h: 0 }, // top
          ].map((f, i) => (
            <Rect
              key={i}
              x={f.x as number}
              y={(f.y as number) - 2}
              width={f.w}
              height={(f.h as number) + 4}
              fill={node.style?.fill || "#444"}
              stroke={node.style?.stroke || "#222"}
              strokeWidth={node.style?.strokeWidth ?? flangeSize / 2}
              cornerRadius={0.5}
            />
          ))}
        </Group>
      );
    }

    case "cross": {
      const armLength = width; // horizontal pipe length
      const branchLength = height; // vertical pipe length
      const pipeWidth = height * 0.2; // thickness of the pipe
      const flangeSize = 1;

      return (
        <Group key={node.id} {...baseGroupProps}>
          {/* Vertical Branch */}
          <Rect
            x={(width - pipeWidth) / 2 - 2} // horizontally centered
            y={1}
            width={(pipeWidth as number) + 4}
            height={branchLength}
            fill={node.style?.fill || "#333"}
            stroke={node.style?.stroke || "#222"}
            strokeWidth={node.style?.strokeWidth ?? 1}
          />
          {/* Horizontal Main Body */}
          <Rect
            x={0}
            y={(height - pipeWidth) / 2 - 2} // vertically centered
            width={armLength}
            height={(pipeWidth as number) + 4}
            fill={node.style?.fill || "#333"}
            stroke={node.style?.stroke || "#222"}
            strokeWidth={node.style?.strokeWidth ?? 1}
          />
          {/*Center Joint*/}
          <Rect
            x={(width - pipeWidth) / 2 - 1.5}
            y={(height - pipeWidth) / 2 - 2.5}
            width={width / 2 - pipeWidth / 2 - 3}
            height={1}
            fill={node.style?.fill || "#333"}
          />

          <Rect
            x={(width - pipeWidth) / 2 - 1.5}
            y={branchLength / 2 + 4.5}
            width={width / 2 - pipeWidth / 2 - 3}
            height={1}
            fill={node.style?.fill || "#333"}
          />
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
            { x: (width - pipeWidth) / 2 - 3, y: 2, w: pipeWidth + 6, h: 0 }, // top

            {
              x: (width - pipeWidth) / 2 - 3,
              y: branchLength - 2,
              w: pipeWidth + 6,
              h: 1,
            }, // bottom
          ].map((f, i) => (
            <Rect
              key={i}
              x={f.x as number}
              y={(f.y as number) - 2}
              width={f.w}
              height={(f.h as number) + 4}
              fill={node.style?.fill || "#444"}
              stroke={node.style?.stroke || "#222"}
              strokeWidth={node.style?.strokeWidth ?? flangeSize / 2}
              cornerRadius={0.5}
            />
          ))}
        </Group>
      );
    }

    case "sprinkler": {
      return (
        <Group key={node.id} {...baseGroupProps}>
          <SprinklerNode width={width} height={height} diagram={diagram} />
        </Group>
      );
    }
    case "isolation-valve": {
      return (
        <Group key={node.id} {...baseGroupProps}>
          <IsolationValveNode width={width} height={height} />
          {node.label?.map((lbl, index) => (
            <Text
              key={`${node.id}-label-${index}`}
              x={lbl.offsetX ?? width / 2}
              y={lbl.offsetY ?? height + 5 + index * 16}
              offsetX={width / 2}
              text={lbl.text}
              fontSize={lbl.fontSize ?? 12}
              fill={`${theme === "dark" ? "white" : "black"}`}
              align="center"
            />
          ))}
        </Group>
      );
    }
    case "control-valve": {
      return (
        <Group key={node.id} {...baseGroupProps}>
          <ControlValveNode width={width} height={height} />
          {node.label?.map((lbl, index) => (
            <Text
              key={`${node.id}-label-${index}`}
              x={lbl.offsetX ?? width / 2}
              y={lbl.offsetY ?? height + 5 + index * 16}
              offsetX={width / 2}
              text={lbl.text}
              fontSize={lbl.fontSize ?? 12}
              fill={`${theme === "dark" ? "white" : "black"}`}
              align="center"
            />
          ))}
        </Group>
      );
    }
    case "water-pump": {
      return (
        <Group
          key={node.id}
          {...baseGroupProps}
          listening={true}
          onClick={() => {
            alert("Status:On");
          }}
          onMouseEnter={(e) => {
            const container = e.target.getStage()?.container();
            if (container) {
              container.style.cursor = "pointer";
            }
          }}
          onMouseLeave={(e) => {
            const container = e.target.getStage()?.container();
            if (container) {
              container.style.cursor = "default";
            }
          }}
        >
          <WaterPumpNode width={width} height={height} />
          {node.label?.map((lbl, index) => (
            <Text
              key={`${node.id}-label-${index}`}
              x={lbl.offsetX ?? width / 2}
              y={lbl.offsetY ?? height + 5 + index * 16}
              offsetX={width / 2}
              text={lbl.text}
              fontSize={lbl.fontSize ?? 12}
              fill={`${theme === "dark" ? "white" : "black"}`}
              align="center"
            />
          ))}
        </Group>
      );
    }
    case "level-transmitter": {
      return (
        <Group key={node.id} {...baseGroupProps}>
          <LevelTransmitterNode width={width} height={height} />
        </Group>
      );
    }
    case "soil-moisture-sensor": {
      return (
        <Group key={node.id} {...baseGroupProps}>
          <SoilMoistureSensorNode width={width} height={height} />
        </Group>
      );
    }
    case "text":
      return (
        <Text
          ref={textRef}
          {...baseGroupProps}
          text={node.text ?? ""}
          fontSize={node.style?.fontSize}
          stroke={node.style?.stroke}
          strokeWidth={node.style?.strokeWidth}
          opacity={node.style?.opacity ?? 1}
          align={node.style?.textAlign ?? "center"}
          fontStyle={node.style?.fontStyle ?? "normal"}
          fill={node.style?.fill ?? (theme === "dark" ? "white" : "black")}
          width={node.width ?? 120}
          wrap="word"
        />
      );
    case "zone": {
      return (
        <Group {...baseGroupProps}>
          <Rect
            width={width}
            height={height}
            fill={node.style?.fill || "lightblue"}
            stroke={node.style?.stroke}
            strokeWidth={node.style?.strokeWidth ?? 0}
            cornerRadius={node.style?.cornerRadius ?? 0}
            opacity={node.style?.opacity ?? 1}
          />
          {node.label?.map((lbl, index) => (
            <Text
              key={`${node.id}-label-${index}`}
              x={lbl.offsetX ?? width / 2}
              y={lbl.offsetY ?? height + 5 + index * 16}
              offsetX={width / 2}
              text={lbl.text}
              fontSize={lbl.fontSize ?? 12}
              fill={`${theme === "dark" ? "white" : "black"}`}
              align="center"
            />
          ))}
        </Group>
      );
    }

    default:
      return (
        <Group {...baseGroupProps}>
          <Rect
            width={width}
            height={height}
            dash={getStrokeDash(
              node.style?.strokeStyle,
              node.style?.strokeWidth,
            )}
            fill={node.style?.fill || "lightblue"}
            stroke={node.style?.stroke}
            strokeWidth={node.style?.strokeWidth ?? 0}
            cornerRadius={node.style?.cornerRadius ?? 0}
            opacity={node.style?.opacity ?? 1}
          />
        </Group>
      );
  }
};
