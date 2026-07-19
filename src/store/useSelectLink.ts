// useSelectLink.ts
import type { DiagramLink } from "@/types/diagramTypes";
import { create } from "zustand";

interface LinkStore {
  selectedLinks: DiagramLink[];
  lastSelectedLink: DiagramLink | null;
  setSelectedLink: (link: DiagramLink, multiSelect?: boolean) => void;
  clearLinkSelection: () => void;
  isLinkSelected: (id: string) => boolean;
}

export const useSelectLink = create<LinkStore>((set, get) => ({
  selectedLinks: [],
  lastSelectedLink: null,
  setSelectedLink: (link, multiSelect = false) =>
    set((state) => {
      if (!multiSelect)
        return { selectedLinks: [link], lastSelectedLink: link };

      const exists = state.selectedLinks.some((l) => l.id === link.id);
      return {
        selectedLinks: exists
          ? state.selectedLinks.filter((l) => l.id !== link.id)
          : [...state.selectedLinks, link],
        lastSelectedLink: exists ? state.lastSelectedLink : link,
      };
    }),
  clearLinkSelection: () => set({ selectedLinks: [], lastSelectedLink: null }),
  isLinkSelected: (id) => get().selectedLinks.some((l) => l.id === id),
}));
