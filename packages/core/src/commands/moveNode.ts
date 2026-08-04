import type { EditorDocument, NodeId } from '../document/types';
import { findNode, findNodeWithLocation, insertNodeAt, removeNodeById } from '../document/tree';
import type { Command } from './types';

/**
 * `newIndex` es la posición en la lista de destino **después** de quitar
 * el nodo de su ubicación original — mismo convenio que `insertNodeAt`.
 */
export function moveNode(nodeId: NodeId, newParentId: NodeId | null, newIndex: number): Command {
  return {
    label: 'Mover nodo',
    targetIds: [nodeId],
    apply(doc: EditorDocument): EditorDocument {
      const removed = removeNodeById(doc.root, nodeId);
      if (!removed) throw new Error(`No existe el nodo ${nodeId}`);
      if (newParentId !== null && !findNode(removed.root, newParentId)) {
        throw new Error(`No existe el nodo padre ${newParentId}`);
      }
      return { ...doc, root: insertNodeAt(removed.root, newParentId, newIndex, removed.removed) };
    },
    invert(doc: EditorDocument): Command {
      const location = findNodeWithLocation(doc.root, nodeId);
      if (!location) throw new Error(`No existe el nodo ${nodeId}`);
      return moveNode(nodeId, location.parentId, location.index);
    },
  };
}
