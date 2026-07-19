// useSelectNode.ts
import type { DiagramNode } from "@/types/diagramTypes";
import { create } from "zustand";

interface NodeStore {
  selectedNodes: DiagramNode[];
  lastSelectedNode: DiagramNode | null;
  setSelectedNode: (node: DiagramNode, multiSelect?: boolean) => void;
  clearSelection: () => void;
  isNodeSelected: (id: string) => boolean;
}

export const useSelectNode = create<NodeStore>((set, get) => ({
  selectedNodes: [],
  lastSelectedNode: null,
  setSelectedNode: (node, multiSelect = false) =>
    set((state) => {
      if (!multiSelect)
        return { selectedNodes: [node], lastSelectedNode: node };

      const exists = state.selectedNodes.some((n) => n.id === node.id);
      return {
        selectedNodes: exists
          ? state.selectedNodes.filter((n) => n.id !== node.id)
          : [...state.selectedNodes, node],
        lastSelectedNode: exists ? state.lastSelectedNode : node, // keep last on deselect
      };
    }),
  clearSelection: () => set({ selectedNodes: [], lastSelectedNode: null }),
  isNodeSelected: (id) => get().selectedNodes.some((n) => n.id === id),
}));
