import { useState } from "react";
import {
  Circle,
  Square,
  LineChart,
  Droplets,
  Gauge,
  Zap,
  Cpu,
  SwitchCamera,
  Type,
  PanelLeftClose,
  PanelRightClose,
  ChevronDown,
  ChevronRight,
  Slash,
  LayoutTemplate,
} from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card } from "@/components/ui/card";
import { NodeStyleEditor } from "./NodeStyleEditorProps";
import type {
  DiagramData,
  DiagramLink,
  DiagramNode,
  Style,
} from "@/types/diagramTypes";
import { useDiagramStore } from "@/store/useDiagramStore";
import { useSelectNode } from "@/store/useSelectNode";
import { NodeTextEditor } from "./NodeTextEditorProps";

type Props = {
  diagram: DiagramData;
  onSave: (data: DiagramData, isDragEnd?: boolean, force?: boolean) => void;
  setshow: (value: boolean) => void;
  show: boolean;
  selectedNodes: DiagramNode[];
  selectedLinks: DiagramLink[];
  lastSelectedNode: DiagramNode | null;
  lastSelectedLink: DiagramLink | null;
};

export function PropertiesPanel({
  diagram,
  onSave,
  setshow,
  show = true,
  selectedNodes,
  selectedLinks,
  lastSelectedNode,
  lastSelectedLink,
}: Props) {
  // Use last selected for style editing
  const selectedNode =
    lastSelectedNode ?? (selectedNodes.length === 1 ? selectedNodes[0] : null);
  const selectedLink =
    lastSelectedLink ?? (selectedLinks.length === 1 ? selectedLinks[0] : null);

  const isConnector = selectedNodes.length === 0 && selectedLinks.length > 0;

  /**
   * When a node IS selected  → patch that node's style inside diagram.nodes
   * When NO node is selected → patch the diagram-level style (diagram.style)
   */
  const handleStyleChange = (
    updatedStyle: DiagramNode["style"],
    updatedLabels?: DiagramNode["label"],
  ) => {
    // ── Multi-node bulk style update ─────────────────────────────────────
    if (selectedNodes.length > 1) {
      const selectedNodeIds = new Set(selectedNodes.map((n) => n.id));
      const updatedNodes = diagram.nodes.map((n) =>
        selectedNodeIds.has(n.id)
          ? {
              ...n,
              style: { ...(n.style ?? {}), ...updatedStyle },
              // Only update label text content, preserve each node's offsets
              label: updatedLabels
                ? n.label?.map((lbl, i) => ({
                    ...lbl,
                    ...(updatedLabels[i] ?? {}),
                    // Keep individual node's position offsets
                    offsetX: lbl.offsetX,
                    offsetY: lbl.offsetY,
                  }))
                : n.label,
            }
          : n,
      );
      onSave({ ...diagram, nodes: updatedNodes }, true);
      return;
    }

    // ── Multi-link bulk style update ─────────────────────────────────────
    if (selectedLinks.length > 1) {
      const selectedLinkIds = new Set(selectedLinks.map((l) => l.id));
      const updatedLinks = diagram.links.map((l) =>
        selectedLinkIds.has(l.id)
          ? { ...l, style: { ...(l.style ?? {}), ...updatedStyle } }
          : l,
      );
      onSave({ ...diagram, links: updatedLinks }, true);
      return;
    }

    // ── Single node update ───────────────────────────────────────────────
    if (selectedNode) {
      const updatedNodes = diagram.nodes.map((n) =>
        n.id === selectedNode.id
          ? {
              ...n,
              style: { ...(n.style ?? {}), ...updatedStyle },
              label: updatedLabels ?? n.label,
            }
          : n,
      );
      onSave({ ...diagram, nodes: updatedNodes }, true);
      return;
    }

    // ── Single connector update ──────────────────────────────────────────
    if (isConnector && selectedLink) {
      const updatedLinks = diagram.links.map((l) =>
        l.id === selectedLink.id
          ? { ...l, style: { ...(l.style ?? {}), ...updatedStyle } }
          : l,
      );
      onSave({ ...diagram, links: updatedLinks }, true);
      return;
    }

    // ── Diagram-level style update ───────────────────────────────────────
    onSave(
      { ...diagram, style: { ...(diagram.style ?? {}), ...updatedStyle } },
      true,
      true,
    );
  };

  // Resolve which style object the editors should receive
  /* const activeStyle: Style = selectedNode
    ? (selectedNode.style ?? {})
    : (diagram.style ?? {}); */

  const activeStyle = selectedNode
    ? (selectedNode.style ?? {})
    : selectedLink
      ? (selectedLink.style ?? {})
      : (diagram.style ?? {});

  // When editing diagram style we still need a shape for NodeStyleEditor.
  // Build a lightweight "virtual" node so the editor has something to bind to.
  const activeNode: DiagramNode | null = isConnector ? null : selectedNode;

  return (
    <div className="relative flex w-full flex-col h-screen border-l shadow-lg">
      {/* ── Toggle Button ──────────────────────────────────────────────────── */}
      <div
        onClick={() => setshow?.(!show)}
        className={`w-full top-1 absolute z-[1] flex p-1 transition-all duration-300 ${
          !show ? "-left-[25px]" : "-left-0"
        }`}
      >
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <button className="grid place-items-center h-5 w-5 cursor-pointer rounded-xs hover:bg-primary/20">
                {show ? (
                  <PanelLeftClose className="h-4 w-4" />
                ) : (
                  <PanelRightClose className="h-4 w-4" />
                )}
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom">
              <p>{show ? "Hide Format" : "Show Format"}</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>

      {/* ── Context header ─────────────────────────────────────────────────── */}
      <div className="absolute top-6 z-[3] w-full px-3 py-1.5 flex items-center gap-1.5 border-b bg-muted/20 backdrop-blur-sm">
        {selectedNodes.length > 1 ? (
          <>
            <Square className="h-3 w-3 text-blue-500" />
            <span className="text-xs font-medium text-blue-500 truncate">
              {selectedNodes.length} nodes selected
            </span>
          </>
        ) : selectedLinks.length > 1 ? (
          <>
            <Slash className="h-3 w-3 text-blue-500" />
            <span className="text-xs font-medium text-blue-500 truncate">
              {selectedLinks.length} connectors selected
            </span>
          </>
        ) : selectedNode ? (
          <>
            <Square className="h-3 w-3 text-muted-foreground" />
            <span className="text-xs font-medium text-muted-foreground truncate capitalize">
              {selectedNode.type} — {selectedNode.id}
            </span>
          </>
        ) : isConnector ? (
          <>
            <Slash className="h-3 w-3 text-muted-foreground" />
            <span className="text-xs font-medium text-muted-foreground truncate">
              Connector — {selectedLink!.id ?? "link"}
            </span>
          </>
        ) : (
          <>
            <LayoutTemplate className="h-3 w-3 text-primary" />
            <span className="text-xs font-semibold text-primary uppercase tracking-wider">
              Diagram Style
            </span>
          </>
        )}
      </div>

      {/* ── Tabs ───────────────────────────────────────────────────────────── */}
      <Tabs
        defaultValue="Style"
        className="absolute top-[52px] z-[2] h-full w-full gap-0"
      >
        <TabsList className="flex w-full bg-muted/30 dark:bg-muted/10 rounded-none backdrop-blur-sm">
          <TabsTrigger
            value="Style"
            className="cursor-pointer flex-1 px-4 py-2 text-xs font-medium rounded-xs transition-all
              data-[state=active]:bg-background data-[state=active]:shadow-sm
              data-[state=active]:text-primary hover:bg-muted/20 dark:hover:bg-muted/5"
          >
            Style
          </TabsTrigger>

          {/* Text tab only makes sense for individual nodes */}
          {selectedNode && (
            <TabsTrigger
              value="Text"
              className="cursor-pointer flex-1 px-4 py-2 text-xs font-medium rounded-xs transition-all
                data-[state=active]:bg-background data-[state=active]:shadow-sm
                data-[state=active]:text-primary hover:bg-muted/20 dark:hover:bg-muted/5"
            >
              Text
            </TabsTrigger>
          )}
        </TabsList>

        {/* Style editor — works for both node and diagram */}
        <NodeStyleEditor
          node={activeNode}
          style={activeStyle}
          isConnector={isConnector}
          backgrounds={diagram.backgrounds}
          onChange={handleStyleChange}
          onBackgroundsChange={(
            bgs, // ← new handler
          ) => onSave({ ...diagram, backgrounds: bgs }, true, true)}
          diagram={diagram}
          onSave={onSave}
          selectedLink={selectedLink}
          onVariantChange={(variant) => {
            if (!selectedNode?.id || !diagram || !onSave) return;
            onSave(
              {
                ...diagram,
                nodes: diagram.nodes.map((n) =>
                  n.id === selectedNode.id ? { ...n, variant } : n,
                ),
              },
              true,
            );
          }}
        />

        {/* Text editor — node only */}
        {selectedNode && (
          <NodeTextEditor
            node={selectedNode}
            style={activeStyle}
            onChange={handleStyleChange}
          />
        )}
      </Tabs>

      {/* ── SCADA Sidebar placeholder ───────────────────────────────────────── */}
      <Card className="rounded-none border-0 shadow-none p-0 bg-card/70 backdrop-blur-sm">
        <ScrollArea className="h-screen px-3 py-2" />
      </Card>
    </div>
  );
}
