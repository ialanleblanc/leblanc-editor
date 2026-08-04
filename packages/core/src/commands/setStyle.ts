import type { EditorDocument, NodeId } from '../document/types';
import { findNode, updateNode } from '../document/tree';
import { assertElementNode } from './assert';
import type { Command } from './types';

/** `value: null` quita la declaración. `coalesceKey` por nodo+propiedad (D2). */
export function setStyle(nodeId: NodeId, prop: string, value: string | null): Command {
  return {
    label: 'Cambiar estilo',
    targetIds: [nodeId],
    coalesceKey: `setStyle:${nodeId}:${prop}`,
    apply(doc: EditorDocument): EditorDocument {
      assertElementNode(findNode(doc.root, nodeId), nodeId);
      return {
        ...doc,
        root: updateNode(doc.root, nodeId, (node) => {
          assertElementNode(node, nodeId);
          return { ...node, style: withStyleProp(node.style, prop, value) };
        }),
      };
    },
    invert(doc: EditorDocument): Command {
      const node = findNode(doc.root, nodeId);
      assertElementNode(node, nodeId);
      const existing = node.style.find(([declaredProp]) => declaredProp === prop);
      return setStyle(nodeId, prop, existing ? existing[1] : null);
    },
  };
}

function withStyleProp(style: [string, string][], prop: string, value: string | null): [string, string][] {
  const withoutProp = style.filter(([declaredProp]) => declaredProp !== prop);
  return value === null ? withoutProp : [...withoutProp, [prop, value]];
}
