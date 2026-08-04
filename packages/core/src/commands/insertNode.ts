import type { EditorDocument, Node as EditorNode, NodeId } from '../document/types';
import { findNode, insertNodeAt } from '../document/tree';
import { removeNode } from './removeNode';
import type { Command } from './types';

/** `parentId: null` inserta a nivel raíz (hijo directo de <body>). */
export function insertNode(parentId: NodeId | null, index: number, node: EditorNode): Command {
  return {
    label: 'Insertar nodo',
    targetIds: [node.id],
    apply(doc: EditorDocument): EditorDocument {
      if (parentId !== null && !findNode(doc.root, parentId)) {
        throw new Error(`No existe el nodo padre ${parentId}`);
      }
      return { ...doc, root: insertNodeAt(doc.root, parentId, index, node) };
    },
    invert(_doc: EditorDocument): Command {
      return removeNode(node.id);
    },
  };
}
