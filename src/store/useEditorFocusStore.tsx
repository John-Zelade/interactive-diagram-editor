import { create } from "zustand";

interface EditorFocusStore {
  isTextEditing: boolean;
  setIsTextEditing: (value: boolean) => void;
}

export const useEditorFocusStore = create<EditorFocusStore>((set) => ({
  isTextEditing: false,
  setIsTextEditing: (value) => set({ isTextEditing: value }),
}));
