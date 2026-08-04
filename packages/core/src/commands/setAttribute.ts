import type { EditorDocument, NodeId } from '../document/types';
import { findNode, updateNode } from '../document/tree';
import { assertElementNode } from './assert';
import type { Command } from './types';

/** `value: null` quita el atributo. */
export function setAttribute(nodeId: NodeId, name: string, value: string | null): Command {
  return {
    label: 'Cambiar atributo',
    targetIds: [nodeId],
    apply(doc: EditorDocument): EditorDocument {
      assertElementNode(findNode(doc.root, nodeId), nodeId);
      return {
        ...doc,
        root: updateNode(doc.root, nodeId, (node) => {
          assertElementNode(node, nodeId);
          const attrs = { ...node.attrs };
          if (value === null) delete attrs[name];
          else attrs[name] = value;
          return { ...node, attrs };
        }),
      };
    },
    invert(doc: EditorDocument): Command {
      const node = findNode(doc.root, nodeId);
      assertElementNode(node, nodeId);
      const hadAttr = Object.prototype.hasOwnProperty.call(node.attrs, name);
      return setAttribute(nodeId, name, hadAttr ? (node.attrs[name] ?? null) : null);
    },
  };
}
