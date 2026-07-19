import type { DiagramData, DiagramLink } from "@/types/diagramTypes";
import { createFileRoute } from "@tanstack/react-router";

import { empty_diagram } from "@/lib/data/mock/diagram";
import Konva from "konva";
import { useEffect, useRef, useState } from "react";
import DiagramEditorCanvas from "@/components/diagram-editor/DiagramEditorCanvas";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Save,
  RotateCcw,
  RotateCw,
  ZoomIn,
  ZoomOut,
  Fullscreen,
  Sun,
  Moon,
  X,
  Pen,
  ChevronDown,
  ChevronUp,
  Info,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useUndoRedo } from "@/hooks/user-undo-redo";
import { PanelComponents } from "@/components/panel-components";
import { useDiagramStore } from "@/store/useDiagramStore";
import { PropertiesPanel } from "@/components/FormatToolSidebar/properties-panel";
import { useTheme } from "@/components/providers/theme-provider";
import DiagramRuntimeCanvas from "@/components/diagram-runtime/DiagramRuntimeCanvas";
import { ConfirmationModal } from "@/components/diagram-editor/confirmation-modal";
import { useSelectNode } from "@/store/useSelectNode";
import { useSelectLink } from "@/store/useSelectLink";

export const Route = createFileRoute("/_home/")({
  component: Overview,
});

export function Overview() {
  const {
    state: diagramState,
    save,
    undo,
    redo,
    reset,
    canRedo,
    canUndo,
    history,
  } = useUndoRedo(empty_diagram as DiagramData);

  // Block navigation. Show confirmation
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (canRedo || canUndo) {
        e.preventDefault();
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [canRedo, canUndo]);

  const { selectedNodes, lastSelectedNode } = useSelectNode();
  const { selectedLinks, lastSelectedLink } = useSelectLink();

  const [showGuide, setShowGuide] = useState(true);

  const { theme, setTheme } = useTheme();
  const [showHeaderMenu, setShowHeaderMenu] = useState<boolean>(true);
  const { stageRef } = useDiagramStore();
  const [showExitEditModal, setShowExitEditModal] = useState(false);
  const [elementsPanelWidth, setElementsPanelWidth] = useState<number>(225);
  const [show, setshow] = useState(false);
  const [format, setFormat] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const [isResizing, setIsResizing] = useState(false);
  const toggleshow = () => {
    setshow((prev) => !prev);
  };
  const toggleformat = () => {
    setFormat((prev) => !prev);
  };

  const handleSave = () => {
    save(diagramState); // or pass modified state from DiagramEditorCanvas
  };

  const [mode, setMode] = useState<"edit" | "runtime">("runtime");

  const saveDiagram = (data: DiagramData) => {
    const json = JSON.stringify(data, null, 2);

    const textarea = document.createElement("textarea");
    textarea.value = json;
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand("copy");
    document.body.removeChild(textarea);

    alert("Diagram JSON copied to clipboard!");
    save(data);
  };

  /* UNDO AND REDO */
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.key === "z") undo();
      if (e.ctrlKey && (e.key === "y" || e.key === "Z")) redo();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [undo, redo]);

  /* Handle makes elements fit */
  const handleFitView = (e: any) => {
    e.preventDefault();
    const stage = stageRef?.current;
    if (!stage) return;

    const nodes = diagramState.nodes;
    const links = diagramState.links; // if you have links, include them
    if (nodes.length === 0) return;

    // Calculate bounding box
    let minX = Infinity,
      minY = Infinity,
      maxX = -Infinity,
      maxY = -Infinity;

    nodes.forEach((node) => {
      minX = Math.min(minX, node.x);
      minY = Math.min(minY, node.y);
      maxX = Math.max(maxX, node.x + (node.width ?? 0));
      maxY = Math.max(maxY, node.y + (node.height ?? 0));
    });

    // Include links points if needed
    links?.forEach((link) => {
      const pts = link.points;
      for (let i = 0; i < pts.length; i += 2) {
        const px = pts[i];
        const py = pts[i + 1];
        minX = Math.min(minX, px);
        minY = Math.min(minY, py);
        maxX = Math.max(maxX, px);
        maxY = Math.max(maxY, py);
      }
    });

    const stageWidth = stage.width();
    const stageHeight = stage.height();
    const padding = 50;

    const contentWidth = maxX - minX;
    const contentHeight = maxY - minY;

    const scale = Math.min(
      stageWidth / (contentWidth + padding * 2),
      stageHeight / (contentHeight + padding * 2),
    );

    const x = stageWidth / 2 - (minX + contentWidth / 2) * scale;
    const y = stageHeight / 2 - (minY + contentHeight / 2) * scale;

    stage.to({
      scaleX: scale,
      scaleY: scale,
      x,
      y,
      duration: 0.2,
      easing: Konva.Easings.EaseInOut,
    });
  };

  const setMarginLeft = () => {
    if (false) return "";
    if (show) return elementsPanelWidth - 8;
    return "";
  };
  const setMarginRight = () => {
    if (false) return "";
    if (format) return "20%";
    return "";
  };

  const setWidth = () => {
    if (format && selectedNodes) {
      return "80%";
    }
    return "100%";
  };

  /*===============================================================================*/
  /*                     Handles for resizing the elements panel                   */
  /*===============================================================================*/

  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsResizing(true);
  };

  const handleMouseMove = (e: MouseEvent) => {
    if (!isResizing || !panelRef.current) return;
    const newWidth = e.clientX; // distance from left
    if (newWidth > 100 && newWidth < window.innerWidth * 0.8) {
      setElementsPanelWidth(newWidth);
    }
  };

  const handleMouseUp = () => {
    setIsResizing(false);
  };

  // Attach mousemove/mouseup to window
  useEffect(() => {
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  });

  const confirmExit = () => {
    setMode("runtime");
    setshow(false);
    setFormat(false);
    localStorage.removeItem("saved_history"); // clear localStorage
    //reset(empty_diagram as DiagramData); // reset the history
    setShowExitEditModal(false);
  };
  return (
    <div className="h-screen flex flex-col overflow-hidden">
      {/* System Header */}
      <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3 dark:border-gray-700">
        <div>
          <h2 className="text-sm font-semibold">Interactive Diagram Editor</h2>
          <p className="text-xs text-muted-foreground">
            Create, connect, and visualize diagrams
          </p>
        </div>
        <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
          Live Demo
        </span>
      </div>

      <ConfirmationModal
        open={showExitEditModal}
        onConfirm={confirmExit}
        onCancel={() => setShowExitEditModal(false)}
      />
      {mode === "edit" && (
        <>
          <div
            ref={panelRef}
            style={{ width: elementsPanelWidth }}
            className={`fixed left-0 top-0 z-[1] !mt-0 h-full  transform gap-4 border-r shadow-lg transition-transform duration-500 ${
              show ? "translate-x-0" : "-translate-x-full"
            }`}
          >
            <PanelComponents setshow={toggleshow} show={show} />

            {/* Resizer bar */}
            <div
              onMouseDown={handleMouseDown}
              className={`absolute top-0 right-0 h-full w-[2px] cursor-ew-resize transition-colors duration-200 ${
                isResizing ? "bg-blue-500" : "hover:bg-blue-500"
              }`}
            />
          </div>

          <div
            className={`fixed right-0 top-0 z-[1] !mt-0 h-full w-[20%] transform gap-4  transition-transform duration-500 ${
              format ? "translate-x-0" : "translate-x-full"
            }`}
          >
            <PropertiesPanel
              selectedNodes={selectedNodes}
              selectedLinks={selectedLinks}
              lastSelectedNode={lastSelectedNode}
              lastSelectedLink={lastSelectedLink}
              diagram={diagramState}
              onSave={(data, isDragEnd) => save(data, isDragEnd)}
              setshow={toggleformat}
              show={format}
            />
          </div>
        </>
      )}

      <div className={`fixed right-0 top-16 z-[1] !mt-0 `}>
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger
              className={`cursor-pointer absolute z-[2] top-0 right-6`}
              asChild
            >
              <Button
                onClick={() => {
                  setShowHeaderMenu(!showHeaderMenu);
                }}
                variant="ghost"
                size="icon"
                className={`h-8 w-8 dark:hover:bg-transparent hover:bg-transparent `}
              >
                {showHeaderMenu ? (
                  <ChevronUp className="h-4 w-4" />
                ) : (
                  <ChevronDown className="h-4 w-4" />
                )}
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              {showHeaderMenu ? "Hide Menu" : "Show Menu"}
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>

      {/* Header Menu */}
      {showHeaderMenu && (
        <div
          className={`flex justify-between items-center px-2 py-1 flex-none`}
        >
          <div
            style={{ marginLeft: setMarginLeft() }}
            className={`flex items-center gap-1 transition-all duration-500 ml-5`}
          >
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger className="cursor-pointer" asChild>
                  <Button
                    onClick={() => {
                      if (mode === "runtime") {
                        setMode("edit");
                        setshow(true);
                        setFormat(true);
                      } else {
                        saveDiagram(diagramState);
                      }
                    }}
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                  >
                    {mode === "runtime" ? (
                      <Pen className="h-4 w-4" />
                    ) : (
                      <Save className="h-4 w-4" />
                    )}
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  {mode === "runtime" ? "Edit" : "Save"}
                </TooltipContent>
              </Tooltip>

              {mode === "edit" && (
                <>
                  <Tooltip>
                    <TooltipTrigger className="cursor-pointer" asChild>
                      <Button
                        onClick={undo}
                        disabled={!canUndo}
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                      >
                        <RotateCcw className="h-4 w-4" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>Undo</TooltipContent>
                  </Tooltip>

                  <Tooltip>
                    <TooltipTrigger className="cursor-pointer" asChild>
                      <Button
                        onClick={redo}
                        disabled={!canRedo}
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                      >
                        <RotateCw className="h-4 w-4" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>Redo</TooltipContent>
                  </Tooltip>
                </>
              )}

              <Tooltip>
                <TooltipTrigger className="cursor-pointer" asChild>
                  <Button variant="ghost" size="icon" className="h-8 w-8">
                    <ZoomIn className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Zoom In</TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger className="cursor-pointer" asChild>
                  <Button variant="ghost" size="icon" className="h-8 w-8">
                    <ZoomOut className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Zoom Out</TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger className="cursor-pointer" asChild>
                  <Button
                    onClick={(e) => {
                      handleFitView(e);
                      if (mode === "edit") {
                        if (show !== format) {
                          if (!show && format) {
                            setshow(true);
                          } else {
                            setshow(false);
                          }
                        } else {
                          setFormat(true);
                          setshow(!show);
                        }
                      }
                    }}
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                  >
                    <Fullscreen className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Fit View</TooltipContent>
              </Tooltip>
            </TooltipProvider>
            {mode === "edit" && (
              <div className="hidden grid ps-2  place-items-center">
                <span className="text-sm text-gray-600 animate-pulse flex">
                  Saving
                  <span className="flex">
                    <span className="animate-bounce [animation-delay:0ms]">
                      .
                    </span>
                    <span className="animate-bounce [animation-delay:150ms]">
                      .
                    </span>
                    <span className="animate-bounce [animation-delay:300ms]">
                      .
                    </span>
                  </span>
                </span>
              </div>
            )}
          </div>
          <div
            style={{ marginRight: setMarginRight() }}
            className={`flex items-center gap-1 transition-all duration-500 mr-12`}
          >
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger className="cursor-pointer" asChild>
                  <Button
                    onClick={() =>
                      setTheme(theme === "light" ? "dark" : "light")
                    }
                    variant="ghost"
                    size="icon"
                    className={`h-8 w-8 dark:hover:bg-transparent hover:bg-transparent ${
                      theme === "light"
                        ? "animate-bounce-up"
                        : "animate-bounce-down"
                    }`}
                  >
                    {theme === "light" ? (
                      <Sun className="h-4 w-4" />
                    ) : (
                      <Moon className="h-4 w-4" />
                    )}
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  {theme === "light" ? "Light Mode" : "Dark Mode"}
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>

            {mode === "edit" && (
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger className="cursor-pointer" asChild>
                    <Button
                      onClick={() => {
                        // If there are unsaved changes, show the modal
                        if (canRedo || canUndo) {
                          setShowExitEditModal(true);
                        } else {
                          setMode("runtime");
                          setshow(false);
                          setFormat(false);
                          localStorage.removeItem("saved_history"); // clear localStorage
                          //reset(empty_diagram as DiagramData); // reset the history
                        }
                      }}
                      variant="ghost"
                      size="icon"
                      className={`h-8 w-8 dark:hover:bg-transparent hover:bg-transparent ${
                        theme === "light"
                          ? "animate-bounce-up"
                          : "animate-bounce-down"
                      }`}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>{"Close"}</TooltipContent>
                </Tooltip>
              </TooltipProvider>
            )}
          </div>
        </div>
      )}

      <div
        style={{
          marginRight: format ? "20%" : "0", // matches sidebar width
          transition: "margin-right 0.5s ease",
        }}
        className="transition-all duration-500  flex border-t border-gray-300 dark:border-gray-600 p-1 pt-0 min-h-0"
      >
        {showGuide && (
          <div className="absolute left-4 bottom-4 z-50 w-72 rounded-xl border border-border bg-background/95 p-4 shadow-xl backdrop-blur">
            <button
              onClick={() => setShowGuide(false)}
              className="absolute right-2 top-2 rounded p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <X size={16} />
            </button>

            <div className="mb-3 flex items-center gap-2">
              <Info size={16} className="text-primary" />
              <h3 className="text-sm font-semibold">Interactive Demo</h3>
            </div>

            {mode === "edit" ? (
              <ul className="space-y-2 text-xs text-muted-foreground">
                <li> Drag shapes to move them.</li>
                <li> Connect shapes using the connection ports.</li>
                <li> Add new shapes from the toolbar.</li>
                <li> Edit labels and resize objects.</li>
                <li> Hold Ctrl + scroll to zoom and drag the canvas to pan.</li>
              </ul>
            ) : (
              <>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Hold Ctrl + scroll to zoom and drag the canvas to pan.
                </p>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  This is a preview of the completed diagram. Switch to edit
                  mode to modify shapes, connections, and layout.
                </p>
              </>
            )}
          </div>
        )}

        {mode === "edit" ? (
          <DiagramEditorCanvas
            diagram={diagramState}
            onSave={(data, isDragEnd) => {
              console.log(`isDragEnd Init:`, isDragEnd);

              save(data, isDragEnd);
            }}
          />
        ) : (
          <DiagramRuntimeCanvas diagram={diagramState} />
        )}
      </div>
    </div>
  );
}
