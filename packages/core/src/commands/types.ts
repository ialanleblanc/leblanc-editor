import type { EditorDocument, NodeId } from '../document/types';

/** Interfaz de CLAUDE.md, ampliada con targetIds/coalesceKey (D2). */
export interface Command {
  label: string;
  readonly targetIds: NodeId[];
  readonly coalesceKey?: string;
  apply(doc: EditorDocument): EditorDocument;
  invert(doc: EditorDocument): Command;
}
