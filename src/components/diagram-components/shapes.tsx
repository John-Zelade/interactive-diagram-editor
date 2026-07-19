import type { DiagramData, DiagramNode } from "@/types/diagramTypes";
import Konva from "konva";

import {
  Rect,
  Circle,
  Ellipse,
  Group,
  Line,
  Image,
  Text,
  TextPath,
  Star,
  Label,
  RegularPolygon,
  Arrow,
  Arc,
} from "react-konva";
import { TextEditableNode } from "./text-editor";
import React, { useState } from "react";
import { useTheme } from "../providers/theme-provider";
import {
  moveGroupNodes,
  updateNodePosition,
} from "@/lib/handlers/nodeHandlers";
import {
  ControlValveNode,
  IsolationValveNode,
  LevelTransmitterNode,
  PolygonNode,
  SoilMoistureSensorNode,
  SprinklerNode,
  WaterPumpNode,
} from "./custom-elements";
import { SHAPE_VARIANTS } from "@/types/shapeRegistry";
import { getStrokeDash } from "@/lib/helper";

interface KonvaElementsProps {
  diagram: DiagramData;
  node: DiagramNode;
  selectedNodeIds: string[];
  selectedLinkIds: string[];
  handleNodeClick: (id: string, node: DiagramNode, e?: MouseEvent) => void;
  onSave: (diagram: DiagramData, isDragEnd?: boolean) => void;
  handleSelectedComponentMove: (
    dx: number,
    dy: number,
    isDragEnd: boolean,
  ) => void;
  editingPolygonId: string | null;
  setEditingPolygonId: (id: string | null) => void;
  images?: { waterMeter?: HTMLImageElement | null };
}

export const Nodes = ({
  diagram,
  node,
  selectedNodeIds,
  selectedLinkIds,
  handleNodeClick,
  onSave,
  handleSelectedComponentMove,
  editingPolygonId,
  setEditingPolygonId,
  images,
}: KonvaElementsProps) => {
  const { theme } = useTheme();

  const width = node.width ?? 60;
  const height = node.height ?? 60;
  const isNodeSelected = node.id ? selectedNodeIds.includes(node.id) : false;

  const commonProps = {
    id: node.id,
    x: node.x + width / 2,
    y: node.y + height / 2,
    rotation: node.rotation ?? 0,
    offsetX: width / 2,
    offsetY: height / 2,

    draggable: true,
    onClick: (e: Konva.KonvaEventObject<MouseEvent>) => {
      if (node.id) {
        handleNodeClick(node.id, node, e.evt);
      }
    },
    onDragStart: (e: any) => {
      const stage = e.target.getStage();
      if (!stage) return;
      stage.container().style.cursor = "grabbing";

      // Skip auto-select if this node is already in any active selection
      if (isNodeSelected && selectedNodeIds.length > 0) return;

      // Auto-select the node when dragging a single node
      if (node.id) {
        handleNodeClick(node.id, node, e.evt);
      }
    },
    onDragMove: (e: any) => {
      const { x, y } = e.target.position();
      const topLeftX = x - width / 2;
      const topLeftY = y - height / 2;

      const currentNode = diagram.nodes.find((n) => n.id === node.id);
      if (!currentNode) return;

      const dx = topLeftX - currentNode.x;
      const dy = topLeftY - currentNode.y;

      // Multi-select move - only move the leader node, others are handled in onDragEnd to avoid multiple updates
      const isMultiSelect =
        isNodeSelected &&
        (selectedNodeIds.length > 1 || selectedLinkIds.length > 0);

      if (isMultiSelect) {
        // Non-leader nodes do nothing — leader is handled in onDragEnd only
        return;
      }

      if (
        node.groupId &&
        !(selectedNodeIds.length > 1 || selectedLinkIds.length > 0)
      ) {
        onSave(
          moveGroupNodes(diagram, node.groupId, dx, dy),
          false, // not drag end
        );
        return;
      }

      // Single node move - live update connected links
      if (node.id) {
        onSave(
          updateNodePosition(
            diagram,
            node.id,
            topLeftX,
            topLeftY,
            width,
            height,
          ),
          false,
        );
      }
    },
    onDragEnd: (e: any) => {
      const stage = e.target.getStage();
      if (!stage) return;
      stage.container().style.cursor = "default";
      const { x, y } = e.target.position();
      const topLeftX = x - width / 2;
      const topLeftY = y - height / 2;

      const currentNode = diagram.nodes.find((n) => n.id === node.id);
      if (!currentNode) return;

      const dx = topLeftX - currentNode.x;
      const dy = topLeftY - currentNode.y;

      if (
        node.groupId &&
        !(selectedNodeIds.length > 1 || selectedLinkIds.length > 0)
      ) {
        onSave(
          moveGroupNodes(diagram, node.groupId, dx, dy),
          true, // drag end
        );
        return;
      }

      if (
        node.id &&
        selectedNodeIds.includes(node.id) &&
        selectedNodeIds.length > 0
      ) {
        const _node = diagram.nodes.find((n) => n.id === node.id);
        if (!_node) return;

        const dx = topLeftX - _node.x;
        const dy = topLeftY - _node.y;
        if (dx === 0 && dy === 0) return;

        //Only call for the first selected node
        if (node.id === selectedNodeIds[0]) {
          handleSelectedComponentMove(dx, dy, true);
        }
        return;
      }
      if (node.id) {
        onSave(
          updateNodePosition(
            diagram,
            node.id,
            topLeftX,
            topLeftY,
            width,
            height,
          ),
          true,
        );
      }
    },
  };

  if (!images?.waterMeter) return null;

  const updateLabelPosition = (
    diagram: DiagramData,
    nodeId: string,
    labelIndex: number,
    offsetX: number,
    offsetY: number,
    onSave: (data: DiagramData, isDragEnd?: boolean) => void,
  ) => {
    const updatedNodes = diagram.nodes.map((n) => {
      if (n.id === nodeId) {
        const updatedLabels = [...(n.label ?? [])];
        updatedLabels[labelIndex] = {
          ...updatedLabels[labelIndex],
          offsetX,
          offsetY,
        };
        return { ...n, label: updatedLabels };
      }
      return n;
    });

    const updatedDiagram: DiagramData = { ...diagram, nodes: updatedNodes };

    onSave(updatedDiagram, true); // true indicates this is from drag end
  };

  switch (node.type) {
    case "meter":
      return (
        <Group key={node.id} {...commonProps}>
          <Image image={images.waterMeter} width={width} height={height} />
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
              draggable
              onDragStart={(e) => {
                e.cancelBubble = true; // stops Group drag
              }}
              onDragMove={(e) => {
                e.cancelBubble = true;
              }}
              onDragEnd={(e) => {
                e.cancelBubble = true;

                const offsetX = e.target.x();
                const offsetY = e.target.y();
                if (node.id) {
                  updateLabelPosition(
                    diagram,
                    node.id,
                    index,
                    offsetX,
                    offsetY,
                    onSave,
                  );
                }
              }}
            />
          ))}
        </Group>
      );

    case "motor":
      return (
        <Rect
          key={node.id}
          {...commonProps}
          width={width}
          height={height}
          fill="purple"
          stroke="indigo"
        />
      );

    case "arrow":
      return (
        <Group key={node.id} {...commonProps}>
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

    case "polygon": {
      return (
        <PolygonNode
          key={node.id}
          diagram={diagram}
          node={node}
          commonProps={commonProps}
          theme={theme}
          width={width}
          height={height}
          isEditing={editingPolygonId === node.id}
          onToggleEdit={() =>
            setEditingPolygonId(
              editingPolygonId === node.id ? null : (node.id ?? null),
            )
          }
          onSave={onSave}
          updateLabelPosition={updateLabelPosition}
        />
      );
    }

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
        <Group key={node.id} {...commonProps}>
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
    }
    case "circle": {
      const variantKey = node.variant ?? "full";
      const variant = SHAPE_VARIANTS[variantKey] ?? SHAPE_VARIANTS["full"];
      const isArc = variant.arcAngle !== undefined;

      return (
        <Group key={node.id} {...commonProps}>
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
              stroke={node.style?.stroke}
              strokeWidth={node.style?.strokeWidth ?? 0}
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
              draggable
              onDragStart={(e) => {
                e.cancelBubble = true; // stops Group drag
              }}
              onDragMove={(e) => {
                e.cancelBubble = true;
              }}
              onDragEnd={(e) => {
                e.cancelBubble = true;

                const offsetX = e.target.x();
                const offsetY = e.target.y();
                if (node.id) {
                  updateLabelPosition(
                    diagram,
                    node.id,
                    index,
                    offsetX,
                    offsetY,
                    onSave,
                  );
                }
              }}
            />
          ))}
        </Group>
      );
    }
    case "text":
      return (
        <TextEditableNode
          key={node.id}
          node={node}
          diagram={diagram}
          onSave={onSave}
          commonProps={commonProps}
        />
      );

    case "ellipse":
      return (
        <Group key={node.id} {...commonProps}>
          <Ellipse
            radiusX={width / 2}
            radiusY={height / 2}
            fill="lightblue"
            stroke="blue"
            strokeWidth={0.5}
          />
        </Group>
      );

    case "capsule":
      return (
        <Rect
          key={node.id}
          {...commonProps}
          width={width ?? 80}
          height={height ?? 40}
          cornerRadius={(height ?? 40) / 2}
          fill="lightblue"
          stroke="blue"
          strokeWidth={0.5}
        />
      );

    case "tank":
      return (
        <Group key={node.id} {...commonProps}>
          <Rect
            width={width ?? 80}
            height={height ?? 40}
            cornerRadius={node.style?.cornerRadius ?? 0}
            fill="lightblue"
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
              fontSize={node.style?.fontSize ?? 12}
              fill={`${theme === "dark" ? "white" : "black"}`}
              align="center"
              draggable
              onDragStart={(e) => {
                e.cancelBubble = true; // stops Group drag
              }}
              onDragMove={(e) => {
                e.cancelBubble = true;
              }}
              onDragEnd={(e) => {
                e.cancelBubble = true;

                const offsetX = e.target.x();
                const offsetY = e.target.y();
                if (node.id) {
                  updateLabelPosition(
                    diagram,
                    node.id,
                    index,
                    offsetX,
                    offsetY,
                    onSave,
                  );
                }
              }}
            />
          ))}
        </Group>
      );
    case "cylinder": {
      const ellipseHeight = Math.min(height * 0.25, width * 0.4);

      return (
        <Group key={node.id} {...commonProps}>
          {/* Body */}
          <Rect
            x={0}
            y={ellipseHeight / 2}
            width={width}
            height={height - ellipseHeight}
            fill="lightblue"
            stroke="blue"
            strokeWidth={0.5}
          />

          {/* Top ellipse */}
          <Ellipse
            x={width / 2}
            y={ellipseHeight / 2}
            radiusX={width / 2}
            radiusY={ellipseHeight / 2}
            fill="lightblue"
            stroke="blue"
            strokeWidth={0.5}
          />

          {/* Bottom ellipse (visual depth) */}
          <Ellipse
            x={width / 2}
            y={height - ellipseHeight / 2}
            radiusX={width / 2}
            radiusY={ellipseHeight / 2}
            fill="lightblue"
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
              fontSize={node.style?.fontSize ?? 12}
              fill={`${theme === "dark" ? "white" : "black"}`}
              align="center"
              draggable
              onDragStart={(e) => {
                e.cancelBubble = true; // stops Group drag
              }}
              onDragMove={(e) => {
                e.cancelBubble = true;
              }}
              onDragEnd={(e) => {
                e.cancelBubble = true;

                const offsetX = e.target.x();
                const offsetY = e.target.y();
                if (node.id) {
                  updateLabelPosition(
                    diagram,
                    node.id,
                    index,
                    offsetX,
                    offsetY,
                    onSave,
                  );
                }
              }}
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
        <Group key={node.id} {...commonProps}>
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
        <Group key={node.id} {...commonProps}>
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
        <Group key={node.id} {...commonProps}>
          <SprinklerNode
            width={width}
            height={height}
            diagram={diagram}
            node={node}
          />
        </Group>
      );
    }
    case "isolation-valve": {
      return (
        <Group key={node.id} {...commonProps}>
          <IsolationValveNode width={width} height={height} />
          {node.label?.map((lbl, index) => (
            <Text
              key={`${node.id}-label-${index}`}
              x={lbl.offsetX ?? width / 2}
              y={lbl.offsetY ?? height + 5 + index * 16}
              offsetX={width / 2}
              text={lbl.text}
              fontSize={node.style?.fontSize ?? 12}
              fill={`${theme === "dark" ? "white" : "black"}`}
              align="center"
              draggable
              onDragStart={(e) => {
                e.cancelBubble = true; // stops Group drag
              }}
              onDragMove={(e) => {
                e.cancelBubble = true;
              }}
              onDragEnd={(e) => {
                e.cancelBubble = true;

                const offsetX = e.target.x();
                const offsetY = e.target.y();
                if (node.id) {
                  updateLabelPosition(
                    diagram,
                    node.id,
                    index,
                    offsetX,
                    offsetY,
                    onSave,
                  );
                }
              }}
            />
          ))}
        </Group>
      );
    }
    case "control-valve": {
      return (
        <Group key={node.id} {...commonProps}>
          <ControlValveNode width={width} height={height} />
          {node.label?.map((lbl, index) => (
            <Text
              key={`${node.id}-label-${index}`}
              x={lbl.offsetX ?? width / 2}
              y={lbl.offsetY ?? height + 5 + index * 16}
              offsetX={width / 2}
              text={lbl.text}
              fontSize={node.style?.fontSize ?? 12}
              fill={`${theme === "dark" ? "white" : "black"}`}
              align="center"
              draggable
              onDragStart={(e) => {
                e.cancelBubble = true; // stops Group drag
              }}
              onDragMove={(e) => {
                e.cancelBubble = true;
              }}
              onDragEnd={(e) => {
                e.cancelBubble = true;

                const offsetX = e.target.x();
                const offsetY = e.target.y();
                if (node.id) {
                  updateLabelPosition(
                    diagram,
                    node.id,
                    index,
                    offsetX,
                    offsetY,
                    onSave,
                  );
                }
              }}
            />
          ))}
        </Group>
      );
    }
    case "water-pump": {
      return (
        <Group key={node.id} {...commonProps}>
          <WaterPumpNode width={width} height={height} />
          {node.label?.map((lbl, index) => (
            <Text
              key={`${node.id}-label-${index}`}
              x={lbl.offsetX ?? width / 2}
              y={lbl.offsetY ?? height + 5 + index * 16}
              offsetX={width / 2}
              text={lbl.text}
              fontSize={node.style?.fontSize ?? 12}
              fill={`${theme === "dark" ? "white" : "black"}`}
              align="center"
              draggable
              onDragStart={(e) => {
                e.cancelBubble = true; // stops Group drag
              }}
              onDragMove={(e) => {
                e.cancelBubble = true;
              }}
              onDragEnd={(e) => {
                e.cancelBubble = true;

                const offsetX = e.target.x();
                const offsetY = e.target.y();
                if (node.id) {
                  updateLabelPosition(
                    diagram,
                    node.id,
                    index,
                    offsetX,
                    offsetY,
                    onSave,
                  );
                }
              }}
            />
          ))}
        </Group>
      );
    }
    case "level-transmitter": {
      return (
        <Group key={node.id} {...commonProps}>
          <LevelTransmitterNode width={width} height={height} />
        </Group>
      );
    }
    case "soil-moisture-sensor": {
      return (
        <Group key={node.id} {...commonProps}>
          <SoilMoistureSensorNode width={width} height={height} />
        </Group>
      );
    }
    case "zone": {
      return (
        <Group key={node.id} {...commonProps}>
          <Rect
            width={width}
            height={height}
            key={node.id}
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
              fontSize={node.style?.fontSize ?? 12}
              fill={`${theme === "dark" ? "white" : "black"}`}
              align="center"
              draggable
              onDragStart={(e) => {
                e.cancelBubble = true; // stops Group drag
              }}
              onDragMove={(e) => {
                e.cancelBubble = true;
              }}
              onDragEnd={(e) => {
                e.cancelBubble = true;

                const offsetX = e.target.x();
                const offsetY = e.target.y();
                if (node.id) {
                  updateLabelPosition(
                    diagram,
                    node.id,
                    index,
                    offsetX,
                    offsetY,
                    onSave,
                  );
                }
              }}
            />
          ))}
        </Group>
      );
    }
    default:
      return (
        <Group key={node.id} {...commonProps}>
          <Rect
            width={width}
            height={height}
            key={node.id}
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
              draggable
              onDragStart={(e) => {
                e.cancelBubble = true; // stops Group drag
              }}
              onDragMove={(e) => {
                e.cancelBubble = true;
              }}
              onDragEnd={(e) => {
                e.cancelBubble = true;

                const offsetX = e.target.x();
                const offsetY = e.target.y();
                if (node.id) {
                  updateLabelPosition(
                    diagram,
                    node.id,
                    index,
                    offsetX,
                    offsetY,
                    onSave,
                  );
                }
              }}
            />
          ))}
        </Group>
      );
  }
};
