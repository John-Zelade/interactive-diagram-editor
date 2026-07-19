import { endpointHasNode } from "@/lib/helper";
import { useEditorFocusStore } from "@/store/useEditorFocusStore";
import type { DiagramData } from "@/types/diagramTypes";
import { v4 as uuidv4 } from "uuid";

export const handleKeyDown = (
  e: KeyboardEvent,

  diagram: DiagramData,
  selectedNodes?: string[],
  selectedLinks?: string[],
  onSave?: (data: DiagramData, isDragEnd?: boolean) => void,
  setSelectedNodes?: (ids: string[]) => void,
  setSelectedLinks?: (ids: string[]) => void,
  setIsCtrlPressed?: (value: boolean) => void,
) => {
  const isCtrl = e.ctrlKey || e.metaKey;

  // Track Ctrl / Cmd key state
  if (e.key === "Control" || e.key === "Meta") {
    setIsCtrlPressed?.(true);
    return;
  }

  // Toggle select/unselect all nodes and links
  if (isCtrl && e.key.toLowerCase() === "a") {
    e.preventDefault();
    const allNodeIds = diagram.nodes
      .map((n) => n.id)
      .filter((id): id is string => Boolean(id));

    const allLinkIds = diagram.links
      .map((l) => l.id)
      .filter((id): id is string => Boolean(id));

    const isAllSelected =
      selectedNodes?.length === allNodeIds.length &&
      selectedLinks?.length === allLinkIds.length;

    setSelectedNodes?.(isAllSelected ? [] : allNodeIds);
    setSelectedLinks?.(isAllSelected ? [] : allLinkIds);
    return;
  }

  // ---- Ctrl + D: Duplicate selected nodes ----
  if (isCtrl && e.key.toLowerCase() === "d") {
    e.preventDefault();
    if (!selectedNodes?.length) return;

    const offset = 20; // offset duplicated nodes for visibility

    // Duplicate nodes
    const duplicatedNodes = diagram.nodes
      .filter((n) => (selectedNodes ?? []).includes(n.id ?? ""))
      .map((n) => ({
        ...n,
        id: uuidv4(), // new unique id
        x: n.x + offset,
        y: n.y + offset,
      }));

    // Map old node ID → new node ID
    const nodeIdMap = new Map<string, string>();
    const selectedOriginalNodes = diagram.nodes.filter((n) =>
      (selectedNodes ?? []).includes(n.id ?? ""),
    );
    selectedOriginalNodes.forEach((n, index) => {
      nodeIdMap.set(n.id ?? "", duplicatedNodes[index].id);
    });

    // Duplicate links that connect selected nodes
    const duplicatedLinks = diagram.links
      .filter((l) =>
        selectedNodes?.every((nodeId) => endpointHasNode(l.endpoints, nodeId)),
      )
      .map((l) => {
        const clonedEndpoints = Array.isArray(l.endpoints)
          ? l.endpoints.map((ep) => ({ ...ep }))
          : l.endpoints
            ? [{ ...l.endpoints }]
            : [];

        const updatedEndpoints = clonedEndpoints.map((ep) => ({
          ...ep,
          node: nodeIdMap.get(ep.node) ?? ep.node,
        }));

        return {
          ...l,
          id: uuidv4(),
          points: l.points.map((p) => p + offset),
          endpoints: updatedEndpoints,
        };
      });

    const newDiagram = {
      ...diagram,
      nodes: [...diagram.nodes, ...duplicatedNodes],
      links: [...diagram.links, ...duplicatedLinks],
    };

    onSave?.(newDiagram, true);

    // Select duplicated nodes and links
    setSelectedNodes?.(duplicatedNodes.map((n) => n.id));
    setSelectedLinks?.(duplicatedLinks.map((l) => l.id));

    return;
  }

  // Nothing selected → nothing to move
  if (!selectedNodes?.length && !selectedLinks?.length) return;

  const STEP = 4;

  if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) {
    e.preventDefault();

    let dx = 0;
    let dy = 0;

    switch (e.key) {
      case "ArrowLeft":
        dx = -STEP;
        break;
      case "ArrowRight":
        dx = STEP;
        break;
      case "ArrowUp":
        dy = -STEP;
        break;
      case "ArrowDown":
        dy = STEP;
        break;
    }

    // Move nodes
    const updatedNodes = diagram.nodes.map((node) =>
      (selectedNodes ?? []).includes(node.id ?? "")
        ? { ...node, x: node.x + dx, y: node.y + dy }
        : node,
    );

    // Move links
    const updatedLinks = diagram.links.map((link) => {
      const isLinkSelected = (selectedLinks ?? []).includes(link.id ?? "");

      const isConnectedToSelectedNode = (selectedNodes ?? []).some(
        (nodeId) =>
          endpointHasNode(link.endpoints, nodeId) ||
          endpointHasNode(link.endpoints, nodeId),
      );

      if (!isLinkSelected && !isConnectedToSelectedNode) return link;

      return {
        ...link,
        points: link.points.map((v, i) => (i % 2 === 0 ? v + dx : v + dy)),
      };
    });

    onSave?.({ ...diagram, nodes: updatedNodes, links: updatedLinks }, true);
  }

  // ---- Backspace/Delete for removing selected nodes and links ----
  if (e.key === "Backspace" || e.key === "Delete") {
    const { isTextEditing } = useEditorFocusStore.getState();

    //Prevent delete nodes while typing in input
    if (isTextEditing) return;
    e.preventDefault();

    // Remove selected nodes
    const remainingNodes = diagram.nodes.filter(
      (node) => !(selectedNodes ?? []).includes(node.id ?? ""),
    );

    // Remove selected links + any links connected to deleted nodes
    const remainingLinks = diagram.links.filter(
      (link) =>
        !(selectedLinks ?? []).includes(link.id ?? "") &&
        !selectedNodes?.some(
          (nodeId) =>
            endpointHasNode(link.endpoints, nodeId) ||
            endpointHasNode(link.endpoints, nodeId),
        ),
    );

    onSave?.(
      { ...diagram, nodes: remainingNodes, links: remainingLinks },
      true,
    );

    // Clear selection after delete
    setSelectedNodes?.([]);
    setSelectedLinks?.([]);
    return;
  }

  // ---- Ctrl + G: Toggle group/ungroup selected nodes ----
  if (isCtrl && e.key.toLowerCase() === "g") {
    e.preventDefault();
    if (!selectedNodes?.length) return;

    // Check if all selected nodes have the same groupId
    const selectedNodesData = diagram.nodes.filter((n) =>
      (selectedNodes ?? []).includes(n.id ?? ""),
    );
    const groupIds = new Set(selectedNodesData.map((n) => n.groupId));

    let newDiagram: DiagramData;

    if (groupIds.size === 1 && groupIds.has(undefined) === false) {
      // All selected nodes have the same groupId → ungroup
      newDiagram = {
        ...diagram,
        nodes: diagram.nodes.map((n) =>
          (selectedNodes ?? []).includes(n.id ?? "")
            ? { ...n, groupId: undefined }
            : n,
        ),
      };
    } else {
      // Not grouped → group them
      const groupId = uuidv4();
      newDiagram = {
        ...diagram,
        nodes: diagram.nodes.map((n) =>
          (selectedNodes ?? []).includes(n.id ?? "") ? { ...n, groupId } : n,
        ),
      };
    }

    onSave?.(newDiagram, true);
    return;
  }
};

export const handleKeyUp = (
  e: KeyboardEvent,
  setIsCtrlPressed?: (value: boolean) => void,
) => {
  if (e.key === "Control" || e.key === "Meta") {
    setIsCtrlPressed?.(false);
  }
};
