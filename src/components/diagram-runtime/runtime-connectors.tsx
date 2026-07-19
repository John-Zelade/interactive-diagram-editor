import { Group, Line, Text } from "react-konva";
import { useTheme } from "../providers/theme-provider";
import { useEffect, useRef } from "react";
import type { DiagramData, DiagramLink } from "@/types/diagramTypes";

interface RuntimeLinkProps {
  link: DiagramLink;
  diagram?: DiagramData;
  type?: "water" | "current" | "default";
}

export const RuntimeLinks = ({
  link,
  diagram,
  type = "default",
}: RuntimeLinkProps) => {
  //console.log(diagram);

  const { theme } = useTheme();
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

    const speed = diagram?.style?.animation?.speed ?? 0.5;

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
    type,
    diagramAnimationEnabled,
    diagramAnimationSpeed,
    linkAnimationEnabled,
    linkAnimationSpeed,
  ]);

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
    <Group id={link.id} listening={false}>
      {/* Base line */}
      <Line
        points={link.points}
        stroke="#555555"
        strokeWidth={8}
        lineCap="square"
        lineJoin="round"
        listening={false}
      />

      {/* Animated foreground */}
      <Line
        ref={lineRef}
        points={link.points}
        stroke={link.style?.stroke ?? "#238ef8"}
        strokeWidth={6}
        lineCap={link.style?.lineType === "dotted" ? "round" : "square"}
        lineJoin="round"
        dash={dashPattern}
        listening={false}
      />
    </Group>
  );
};
