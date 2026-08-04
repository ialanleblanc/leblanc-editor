import { createEmptyDocument } from '../document/defaults';
import type { EditorDocument, ElementNode, Node, TextNode } from '../document/types';

export function el(id: string, overrides: Partial<ElementNode> = {}): ElementNode {
  return { type: 'element', id, tag: 'div', attrs: {}, style: [], children: [], ...overrides };
}

export function text(id: string, value: string): TextNode {
  return { type: 'text', id, value };
}

export function sampleDoc(root: Node[]): EditorDocument {
  return { ...createEmptyDocument(), root };
}
