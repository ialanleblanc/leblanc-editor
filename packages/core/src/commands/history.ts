import type { EditorDocument, NodeId } from '../document/types';
import type { Command } from './types';

/** D2: mismo número que el debounce de snapshot del prototipo. */
const COALESCE_WINDOW_MS = 420;

interface UndoEntry {
  invert: Command;
  coalesceKey: string | undefined;
  timestamp: number;
  label: string;
}

export type OnHistoryChange = (doc: EditorDocument, targetIds: NodeId[]) => void;

export interface History {
  readonly document: EditorDocument;
  readonly canUndo: boolean;
  readonly canRedo: boolean;
  execute(command: Command): void;
  undo(): boolean;
  redo(): boolean;
}

/**
 * Pila de comandos, no de snapshots (D2). `undo`/`redo` se derivan el uno
 * del otro con `Command.invert`, sin guardar las dos direcciones.
 */
export function createHistory(initialDoc: EditorDocument, onChange?: OnHistoryChange): History {
  let current = initialDoc;
  const undoStack: UndoEntry[] = [];
  let redoStack: UndoEntry[] = [];

  function execute(command: Command): void {
    const before = current;
    current = command.apply(before);
    redoStack = [];

    const top = undoStack[undoStack.length - 1];
    const now = Date.now();
    if (command.coalesceKey && top?.coalesceKey === command.coalesceKey && now - top.timestamp < COALESCE_WINDOW_MS) {
      top.timestamp = now;
    } else {
      undoStack.push({
        invert: command.invert(before),
        coalesceKey: command.coalesceKey,
        timestamp: now,
        label: command.label,
      });
    }
    onChange?.(current, command.targetIds);
  }

  function undo(): boolean {
    const top = undoStack.pop();
    if (!top) return false;
    const before = current;
    current = top.invert.apply(before);
    redoStack.push({
      invert: top.invert.invert(before),
      coalesceKey: undefined,
      timestamp: Date.now(),
      label: top.label,
    });
    onChange?.(current, top.invert.targetIds);
    return true;
  }

  function redo(): boolean {
    const top = redoStack.pop();
    if (!top) return false;
    const before = current;
    current = top.invert.apply(before);
    undoStack.push({
      invert: top.invert.invert(before),
      coalesceKey: undefined,
      timestamp: Date.now(),
      label: top.label,
    });
    onChange?.(current, top.invert.targetIds);
    return true;
  }

  return {
    get document() {
      return current;
    },
    get canUndo() {
      return undoStack.length > 0;
    },
    get canRedo() {
      return redoStack.length > 0;
    },
    execute,
    undo,
    redo,
  };
}
