import type { EditorDocument, Node } from './types';

/**
 * Representación de un EditorDocument sin ids (D3: el round-trip se compara
 * por árbol normalizado, no por string, y los ids no son deterministas).
 */
export function normalizeDocument(doc: EditorDocument): unknown {
  return {
    schemaVersion: doc.schemaVersion,
    meta: doc.meta,
    tokens: doc.tokens,
    headExtras: doc.headExtras.map((entry) => entry.html),
    body: doc.body,
    root: doc.root.map(normalizeNode),
    aiPatches: doc.aiPatches.map(({ id: _id, ...rest }) => rest),
    assets: doc.assets.map(({ id: _id, ...rest }) => rest),
  };
}

function normalizeNode(node: Node): unknown {
  switch (node.type) {
    case 'text':
      return { type: 'text', value: node.value };
    case 'comment':
      return { type: 'comment', value: node.value };
    case 'raw':
      return { type: 'raw', html: node.html };
    case 'element':
      return {
        type: 'element',
        tag: node.tag,
        attrs: node.attrs,
        style: node.style,
        children: node.children.map(normalizeNode),
      };
  }
}
