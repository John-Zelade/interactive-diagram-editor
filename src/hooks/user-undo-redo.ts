import { useRef, useState, useCallback } from "react";
import type { DiagramData } from "@/types/diagramTypes";

export function useUndoRedo(initialState: DiagramData) {
  const [state, setState] = useState<DiagramData>(initialState);

  const history = useRef<DiagramData[]>([initialState]);
  const pointer = useRef<number>(0);

  const save = useCallback(
    (newState: DiagramData, isDragEnd?: boolean, force = false) => {
      const current = history.current[pointer.current];

      if (!force && JSON.stringify(current) === JSON.stringify(newState)) {
        setState(newState);
        return;
      }

      if (isDragEnd || force) {
        history.current = history.current.slice(0, pointer.current + 1);
        history.current.push(newState);
        pointer.current++;
      }

      setState(newState);
    },
    [],
  );

  const undo = useCallback(() => {
    if (pointer.current === 0) return;

    pointer.current--;
    setState(history.current[pointer.current]);
  }, []);

  const redo = useCallback(() => {
    if (pointer.current >= history.current.length - 1) return;

    pointer.current++;
    setState(history.current[pointer.current]);
  }, []);

  const reset = useCallback((newInitial: DiagramData) => {
    history.current = [newInitial];
    pointer.current = 0;
    setState(newInitial);
  }, []);

  return {
    state,
    save,
    undo,
    redo,
    canUndo: pointer.current > 0,
    canRedo: pointer.current < history.current.length - 1,
    reset,
    setState,
    history: history.current, // debug -> check history saved
  };
}
