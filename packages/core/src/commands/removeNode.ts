import type { EditorDocument, NodeId } from '../document/types';
import { findNodeWithLocation, removeNodeById } from '../document/tree';
import { insertNode } from './insertNode';
import type { Command } from './types';

export function removeNode(nodeId: NodeId): Command {
  return {
    label: 'Eliminar nodo',
    targetIds: [nodeId],
    apply(doc: EditorDocument): EditorDocument {
      const result = removeNodeById(doc.root, nodeId);
      if (!result) throw new Error(`No existe el nodo ${nodeId}`);
      return { ...doc, root: result.root };
    },
    invert(doc: EditorDocument): Command {
      const location = findNodeWithLocation(doc.root, nodeId);
      if (!location) throw new Error(`No existe el nodo ${nodeId}`);
      return insertNode(location.parentId, location.index, location.node);
    },
  };
}
