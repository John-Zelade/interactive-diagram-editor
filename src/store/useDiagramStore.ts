import { create } from "zustand";
import Konva from "konva";
import type { DiagramData } from "@/types/diagramTypes";

interface DiagramStore {
  stageRef: React.RefObject<Konva.Stage | null> | null;
  setStageRef: (ref: React.RefObject<Konva.Stage | null>) => void;
  diagram: DiagramData;
  setDiagram: (data: DiagramData) => void;
  scale: number;
  setScale: (s: number) => void;
  position: { x: number; y: number };
  setPosition: (pos: { x: number; y: number }) => void;
}

export const useDiagramStore = create<DiagramStore>((set) => ({
  stageRef: null,
  setStageRef: (ref) => set({ stageRef: ref }),
  diagram: { id: "", nodes: [], links: [] }, // initial value
  setDiagram: (data) => set({ diagram: data }),
  scale: 1,
  setScale: (s) => set({ scale: s }),
  position: { x: 0, y: 0 },
  setPosition: (pos) => set({ position: pos }),
}));
