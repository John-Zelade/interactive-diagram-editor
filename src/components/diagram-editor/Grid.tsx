import React from "react";
import { Layer, Line } from "react-konva";
import type Konva from "konva";

interface GridProps {
  stageRef: React.RefObject<Konva.Stage | null>;
  gridSize?: number;
  stroke?: string;
  strokeWidth?: number;
}

export const GridComponent: React.FC<GridProps> = ({
  stageRef,
  gridSize = 50,
  stroke = "#ddd",
  strokeWidth = 1,
}) => {
  const stage = stageRef.current;
  if (!stage) return null;

  const scale = stage.scaleX();
  const width = stage.width();
  const height = stage.height();

  // Compute visible grid bounds
  const startX =
    Math.floor((-stage.x() - width) / (gridSize * scale)) * gridSize;
  const endX =
    Math.floor((-stage.x() + width * 2) / (gridSize * scale)) * gridSize;

  const startY =
    Math.floor((-stage.y() - height) / (gridSize * scale)) * gridSize;
  const endY =
    Math.floor((-stage.y() + height * 2) / (gridSize * scale)) * gridSize;

  const lines = [];

  // vertical lines
  for (let x = startX; x < endX; x += gridSize) {
    lines.push(
      <Line
        key={`v-${x}`}
        points={[x, startY, x, endY]}
        stroke={stroke}
        strokeWidth={strokeWidth}
      />
    );
  }

  // horizontal lines
  for (let y = startY; y < endY; y += gridSize) {
    lines.push(
      <Line
        key={`h-${y}`}
        points={[startX, y, endX, y]}
        stroke={stroke}
        strokeWidth={strokeWidth}
      />
    );
  }

  return <Layer listening={false}>{lines}</Layer>;
};
