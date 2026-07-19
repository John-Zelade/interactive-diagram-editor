import { Html } from "react-konva-utils";
import { useEffect, useRef, useState } from "react";
import { Text, Transformer } from "react-konva";
import type { DiagramData, DiagramNode } from "@/types/diagramTypes";
import Konva from "konva";
import { useTheme } from "../providers/theme-provider";
import { useEditorFocusStore } from "@/store/useEditorFocusStore";
import { useSelectNode } from "@/store/useSelectNode";

interface TextEditableNodeProps {
  node: DiagramNode;
  diagram: DiagramData;
  onSave: (diagram: DiagramData, isDragEnd?: boolean) => void;
  commonProps: {
    id: string | undefined;
    x: number;
    y: number;
    width?: number;
    height?: number;
    draggable?: boolean;
    onClick?: (e: Konva.KonvaEventObject<MouseEvent>) => void;
    onDragStart?: (e: Konva.KonvaEventObject<DragEvent>) => void;
    onDragMove?: (e: Konva.KonvaEventObject<DragEvent>) => void;
    onDragEnd?: (e: Konva.KonvaEventObject<DragEvent>) => void;
  };
}

export const TextEditableNode = ({
  node,
  diagram,
  onSave,
  commonProps,
}: TextEditableNodeProps) => {
  const { theme } = useTheme();
  const { selectedNodes } = useSelectNode();
  const setIsTextEditing = useEditorFocusStore((s) => s.setIsTextEditing);
  const textAreaRef = useRef<Konva.Text>(null);
  const trRef = useRef<Konva.Transformer>(null);
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [textWidth, setTextWidth] = useState<number>(node.width ?? 120);
  const [textHeight, setTextHeight] = useState<number>(node.height ?? 30);

  const isNodeSelected = node.id
    ? selectedNodes.some((n) => {
        return n.id === node.id;
      })
    : false;

  const handleDblClick = () => {
    setIsEditing(true);
    setIsTextEditing(true);
  };

  const handleTextChange = (newText: string) => {
    const updatedNodes = diagram.nodes.map((n) =>
      n.id === node.id ? { ...n, text: newText } : n,
    );
    onSave({ ...diagram, nodes: updatedNodes });
  };

  const handleBlur = (e: React.FocusEvent<HTMLTextAreaElement>) => {
    handleTextChange(e.target.value);
    setIsEditing(false);
    setIsTextEditing(false); // release the lock
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    e.stopPropagation();
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleTextChange(e.currentTarget.value);
      setIsEditing(false);
      setIsTextEditing(false);
    }
    if (e.key === "Escape") {
      setIsEditing(false);
      setIsTextEditing(false);
    }
  };

  const handleTransform = () => {
    if (!textAreaRef.current) return;

    const newWidth = textAreaRef.current.width() * textAreaRef.current.scaleX();
    const newHeight =
      textAreaRef.current.height() * textAreaRef.current.scaleY();

    textAreaRef.current.scaleX(1);
    textAreaRef.current.scaleY(1);

    setTextWidth(newWidth);
    setTextHeight(newHeight);

    const updatedNodes = diagram.nodes.map((n) =>
      n.id === node.id ? { ...n, width: newWidth, height: newHeight } : n,
    );
    onSave({ ...diagram, nodes: updatedNodes }, true);
  };

  // Attach Transformer only when not editing
  useEffect(() => {
    if (!trRef.current || !textAreaRef.current) return;

    if (isNodeSelected && !isEditing) {
      trRef.current.nodes([textAreaRef.current]);
    } else {
      trRef.current.nodes([]);
    }
    trRef.current.getLayer()?.batchDraw();
  }, [isEditing, isNodeSelected]);
  return (
    <>
      <Text
        ref={textAreaRef}
        text={node.text ?? "Text"}
        {...commonProps}
        fontSize={node.style?.fontSize}
        stroke={node.style?.stroke}
        strokeWidth={node.style?.strokeWidth}
        opacity={node.style?.opacity ?? 1}
        align={node.style?.textAlign ?? "center"}
        fontStyle={node.style?.fontStyle ?? "normal"}
        width={textWidth}
        wrap="word" //allow wrapping
        visible={!isEditing}
        fill={node.style?.fill ?? (theme === "dark" ? "white" : "black")}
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
        onDblClick={handleDblClick}
        onTransform={handleTransform}
      />

      {isEditing &&
        textAreaRef.current &&
        (() => {
          return (
            <Html>
              <textarea
                autoFocus
                defaultValue={node.text}
                style={{
                  position: "absolute",
                  top: `${node.y}px`,
                  left: `${node.x}px`,
                  width: `${textWidth}px`,
                  height: `${textHeight}px`,
                  fontSize: `${node.style?.fontSize ?? 12}px`,
                  fontFamily: "Arial",
                  padding: 0,
                  margin: 0,
                  resize: "none",
                  outline: "none",
                  textAlign: "center",
                  boxSizing: "border-box",
                  zIndex: 9999,
                  transform: `rotate(${node.rotation ?? 0}deg)`,
                  transformOrigin: "center center",
                  overflow: "auto", // <-- hide scrollbars

                  /* Hide scrollbar for Webkit browsers */
                  scrollbarWidth: "none", // Firefox
                  msOverflowStyle: "none", // IE 10+

                  lineHeight: 1,

                  /*whiteSpace: "pre-wrap", // <-- allow wrapping
                  wordWrap: "break-word", // <-- break long words */
                }}
                onBlur={handleBlur}
                onKeyDown={handleKeyDown}
                onInput={(e) => {
                  const textarea = e.currentTarget;
                  textarea.style.height = "auto";
                  textarea.style.height = `${textarea.scrollHeight}px`;
                }}
              />
            </Html>
          );
        })()}

      {/* Show transformer when selected but NOT editing */}
      {isNodeSelected && !isEditing && (
        <Transformer
          ref={trRef}
          rotateEnabled={true}
          enabledAnchors={["middle-left", "middle-right"]}
          onTransformEnd={() => {
            if (!textAreaRef.current) return;

            // Get final size and rotation
            const node = textAreaRef.current;
            const newWidth = node.width() * node.scaleX();
            const newHeight = node.height() * node.scaleY();
            const newRotation = node.rotation();

            // Reset scale to 1 (Konva recommends this)
            node.scaleX(1);
            node.scaleY(1);

            // Update state
            setTextWidth(newWidth);
            setTextHeight(newHeight);

            // Save to diagram
            const updatedNodes = diagram.nodes.map((n) =>
              n.id === node.id()
                ? {
                    ...n,
                    width: newWidth,
                    height: newHeight,
                    rotation: newRotation,
                  }
                : n,
            );
            onSave({ ...diagram, nodes: updatedNodes }, true);
          }}
        />
      )}
    </>
  );
};
