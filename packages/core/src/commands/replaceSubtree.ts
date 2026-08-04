import type { EditorDocument, Node as EditorNode, NodeId } from '../document/types';
import { findNode, updateNode } from '../document/tree';
import type { Command } from './types';

/**
 * Reemplaza el nodo `nodeId` por `newNode` completo (puede traer un id
 * distinto — caso de uso: aplicar un AIPatch que reescribe el marcado).
 * `targetIds` incluye ambos ids: el renderer borra el elemento viejo e
 * inserta el nuevo en la misma posición.
 */
export function replaceSubtree(nodeId: NodeId, newNode: EditorNode): Command {
  return {
    label: 'Reemplazar contenido',
    targetIds: [nodeId, newNode.id],
    apply(doc: EditorDocument): EditorDocument {
      if (!findNode(doc.root, nodeId)) throw new Error(`No existe el nodo ${nodeId}`);
      return { ...doc, root: updateNode(doc.root, nodeId, () => newNode) };
    },
    invert(doc: EditorDocument): Command {
      const oldNode = findNode(doc.root, nodeId);
      if (!oldNode) throw new Error(`No existe el nodo ${nodeId}`);
      return replaceSubtree(newNode.id, oldNode);
    },
  };
}
