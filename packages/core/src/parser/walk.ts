import type { Node as EditorNode } from '../document/types';

const ELEMENT_NODE = 1;
const TEXT_NODE = 3;
const COMMENT_NODE = 8;

/**
 * Recorrido de nodos compartido por el parser principal (htmlToDocument) y
 * por parseInlineFragment (D5): lo no reconocido en `allowedTags` cae a
 * RawNode con su outerHTML intacto (D1).
 */
export function walkChildren(
  parent: globalThis.Node,
  nextId: () => string,
  allowedTags: readonly string[],
): EditorNode[] {
  const result: EditorNode[] = [];
  parent.childNodes.forEach((child) => {
    const node = walkNode(child, nextId, allowedTags);
    if (node) result.push(node);
  });
  return result;
}

function walkNode(
  child: globalThis.Node,
  nextId: () => string,
  allowedTags: readonly string[],
): EditorNode | null {
  if (child.nodeType === TEXT_NODE) {
    return { type: 'text', id: nextId(), value: child.textContent ?? '' };
  }
  if (child.nodeType === COMMENT_NODE) {
    return { type: 'comment', id: nextId(), value: child.textContent ?? '' };
  }
  if (child.nodeType === ELEMENT_NODE) {
    const el = child as Element;
    const tag = el.tagName.toLowerCase();
    if (allowedTags.includes(tag)) {
      return {
        type: 'element',
        id: nextId(),
        tag,
        attrs: readAttrs(el),
        style: readStyle(el),
        children: walkChildren(el, nextId, allowedTags),
      };
    }
    return { type: 'raw', id: nextId(), html: el.outerHTML };
  }
  return null;
}

export function readAttrs(el: Element): Record<string, string> {
  const attrs: Record<string, string> = {};
  Array.from(el.attributes).forEach((attr) => {
    if (attr.name === 'style') return;
    attrs[attr.name] = attr.value;
  });
  return attrs;
}

export function readStyle(el: Element): [string, string][] {
  const declaration = (el as HTMLElement).style;
  const pairs: [string, string][] = [];
  for (let i = 0; i < declaration.length; i += 1) {
    const prop = declaration.item(i);
    const value = declaration.getPropertyValue(prop);
    const priority = declaration.getPropertyPriority(prop);
    pairs.push([prop, priority ? `${value} !important` : value]);
  }
  return pairs;
}
