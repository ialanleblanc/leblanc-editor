import type { EditorDocument, Node as EditorNode, NodeId } from '../document/types';
import { findNode, updateNode } from '../document/tree';
import { assertElementNode } from './assert';
import type { Command } from './types';

/**
 * D5: reemplaza el array `children` completo de un nodo "de texto" — no
 * fija un string escalar. Lo consume el `blur` de contentEditable
 * (`parser/parseInlineFragment`) y el manejo de `paste`.
 */
export function setText(nodeId: NodeId, children: EditorNode[]): Command {
  return {
    label: 'Editar texto',
    targetIds: [nodeId],
    coalesceKey: `setText:${nodeId}`,
    apply(doc: EditorDocument): EditorDocument {
      assertElementNode(findNode(doc.root, nodeId), nodeId);
      return {
        ...doc,
        root: updateNode(doc.root, nodeId, (node) => {
          assertElementNode(node, nodeId);
          return { ...node, children };
        }),
      };
    },
    invert(doc: EditorDocument): Command {
      const node = findNode(doc.root, nodeId);
      assertElementNode(node, nodeId);
      return setText(nodeId, node.children);
    },
  };
}
