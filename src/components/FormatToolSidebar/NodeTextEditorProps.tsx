import { useEffect, useMemo, useState } from "react";
import { TabsContent } from "@/components/ui/tabs";
import { ScrollArea } from "../ui/scroll-area";
import type { DiagramNode } from "@/types/diagramTypes";
import { debounce } from "@/lib/helper";
import { Trash2 } from "lucide-react";
import { Button } from "../ui/button";
import { Label } from "../ui/label";
import { Input } from "../ui/input";
import { useEditorFocusStore } from "@/store/useEditorFocusStore";

interface NodeTextEditorProps {
  node: DiagramNode | null;
  style: {
    fill?: string;
    stroke?: string;
    strokeWidth?: number;
    opacity?: number;
    fontSize?: number;
    fontFamily?: string;
    fontStyle?: "normal" | "bold" | "italic" | "bold italic";
    textAlign?: "left" | "center" | "right";
    verticalAlign?: "top" | "middle" | "bottom";
    fillText?: string;
    cornerRadius?: number;
  };
  onChange: (
    style: DiagramNode["style"],
    labels?: DiagramNode["label"],
  ) => void;
}

type LabelData = NonNullable<DiagramNode["label"]>[number];

export function NodeTextEditor({ node, style, onChange }: NodeTextEditorProps) {
  const { setIsTextEditing } = useEditorFocusStore();
  const [localStyle, setLocalStyle] = useState(style);
  const [localLabels, setLocalLabels] = useState<LabelData[]>(
    node?.label ?? [],
  );

  // 🔹 DEBOUNCE onChange to prevent lag when typing or changing style
  const debouncedOnChange = useMemo(
    () =>
      debounce(
        (
          updatedStyle: typeof localStyle,
          updatedLabels?: typeof localLabels,
        ) => {
          onChange(updatedStyle, updatedLabels);
        },
        200,
      ),
    [onChange],
  );

  const handleStyleChange = (key: keyof typeof localStyle, value: any) => {
    const updated = { ...localStyle, [key]: value };
    setLocalStyle(updated);
    debouncedOnChange(updated, localLabels);
  };

  const handleLabelRotationChange = (index: number, rotation: number) => {
    const updatedLabels = [...localLabels];
    updatedLabels[index] = { ...updatedLabels[index], rotation };
    setLocalLabels(updatedLabels);
    debouncedOnChange(localStyle, updatedLabels);
  };

  const handleLabelTextChange = (index: number, text: string) => {
    const updatedLabels = [...localLabels];
    updatedLabels[index] = { ...updatedLabels[index], text };
    setLocalLabels(updatedLabels);
    debouncedOnChange(localStyle, updatedLabels);
  };

  const addLabel = () => {
    const updatedLabels = [
      ...localLabels,
      { text: "", offsetX: 0, offsetY: 0 },
    ];
    setLocalLabels(updatedLabels);
    debouncedOnChange(localStyle, updatedLabels);
  };

  const removeLabel = (index: number) => {
    const updatedLabels = localLabels.filter((_, i) => i !== index);
    setLocalLabels(updatedLabels);
    debouncedOnChange(localStyle, updatedLabels);
  };

  useEffect(() => {
    return () => debouncedOnChange.cancel?.();
  }, [debouncedOnChange]);

  return (
    <ScrollArea className="overflow-auto">
      <TabsContent value="Text" className="p-2 flex flex-col text-xs">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mb-3">
          {/* Font Size */}
          <div className="flex flex-col gap-1">
            <label className="font-medium">Font Size</label>
            <input
              type="number"
              min={8}
              max={72}
              value={localStyle.fontSize ?? 12}
              onChange={(e) =>
                handleStyleChange("fontSize", Number(e.target.value))
              }
              className="w-full border rounded-xs px-1"
            />
          </div>

          {/* Font Family */}
          <div className="flex flex-col gap-1">
            <label className="font-medium">Font Family</label>
            <select
              value={localStyle.fontFamily ?? "Arial"}
              onChange={(e) => handleStyleChange("fontFamily", e.target.value)}
              className="w-full border rounded-xs px-1"
            >
              <option value="Arial">Arial</option>
              <option value="Tahoma">Tahoma</option>
              <option value="Verdana">Verdana</option>
              <option value="Times New Roman">Times New Roman</option>
            </select>
          </div>

          {/* Font Style */}
          <div className="flex flex-col gap-1">
            <label className="font-medium">Font Style</label>
            <select
              value={localStyle.fontStyle ?? "normal"}
              onChange={(e) => handleStyleChange("fontStyle", e.target.value)}
              className="w-full border rounded-xs px-1"
            >
              <option value="normal">Normal</option>
              <option value="bold">Bold</option>
              <option value="italic">Italic</option>
              <option value="bold italic">Bold Italic</option>
            </select>
          </div>

          {/* Text Align */}
          <div className="flex flex-col gap-1">
            <label className="font-medium">Text Align</label>
            <select
              value={localStyle.textAlign ?? "center"}
              onChange={(e) => handleStyleChange("textAlign", e.target.value)}
              className="w-full border rounded-xs px-1"
            >
              <option value="left">Left</option>
              <option value="center">Center</option>
              <option value="right">Right</option>
            </select>
          </div>

          {/* Vertical Align */}
          <div className="flex flex-col gap-1">
            <label className="font-medium">Vertical Align</label>
            <select
              value={localStyle.verticalAlign ?? "middle"}
              onChange={(e) =>
                handleStyleChange("verticalAlign", e.target.value)
              }
              className="w-full border rounded-xs px-1"
            >
              <option value="top">Top</option>
              <option value="middle">Middle</option>
              <option value="bottom">Bottom</option>
            </select>
          </div>
        </div>

        {/* Label Texts */}
        {node?.type !== "text" && (
          <div className="flex flex-col gap-2 mt-4">
            <Label className="font-medium">Labels</Label>
            {localLabels?.map((label, index) => (
              <div
                key={index}
                className="flex flex-col gap-1 border rounded-xs p-2"
              >
                <div key={index} className="flex gap-2 items-center">
                  <Input
                    type="text"
                    value={label.text}
                    onFocus={() => setIsTextEditing(true)}
                    onBlur={() => setIsTextEditing(false)}
                    onChange={(e) =>
                      handleLabelTextChange(index, e.target.value)
                    }
                    className="border px-1 rounded-xs flex-1 h-5 !text-xs"
                  />
                  <Button
                    onClick={() => removeLabel(index)}
                    className="size-0 cursor-pointer hover:bg-transparent bg-transparent text-red-500 hover:text-red-800 px-2 rounded-xs"
                  >
                    <Trash2 />
                  </Button>
                </div>

                {/* Rotation control */}
                <div className="flex items-center gap-2 mt-1">
                  <label className="font-medium text-xs text-muted-foreground w-14 shrink-0">
                    Rotation
                  </label>
                  <input
                    type="range"
                    min={-180}
                    max={180}
                    step={1}
                    value={label.rotation ?? 0}
                    onChange={(e) =>
                      handleLabelRotationChange(index, Number(e.target.value))
                    }
                    className="flex-1 h-3"
                  />
                  <input
                    type="number"
                    min={-180}
                    max={180}
                    value={label.rotation ?? 0}
                    onFocus={() => setIsTextEditing(true)}
                    onBlur={() => setIsTextEditing(false)}
                    onChange={(e) =>
                      handleLabelRotationChange(index, Number(e.target.value))
                    }
                    className="w-12 border rounded-xs px-1 text-xs h-5"
                  />
                  <span className="text-xs text-muted-foreground">°</span>
                </div>
              </div>
            ))}
            <Button
              onClick={addLabel}
              className="bg-blue-500 hover:bg-blue-800 dark:hover:bg-blue-500 dark:bg-blue-800 cursor-pointer  text-white px-2 py-1 rounded-xs mt-2 w-full"
            >
              Add Label
            </Button>
          </div>
        )}
      </TabsContent>
    </ScrollArea>
  );
}
