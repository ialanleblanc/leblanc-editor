import type { EditorDocument, Node as EditorNode, NodeId } from '../document/types';
import { findNode, findNodeWithLocation } from '../document/tree';
import { DATA_NODE_ATTR } from '../document/constants';
import { projectDocument, renderNode } from '../serializer/buildDom';
import { neutralizeMotion } from './neutralizeMotion';

export interface Renderer {
  /** Proyección completa inicial (D1: el iframe es una proyección, nunca la fuente de verdad). */
  mount(doc: EditorDocument): void;
  /**
   * Reconcilia solo `targetIds` (D2): reconstruye el subárbol de cada id
   * y lo coloca en su posición actual, o lo borra si ya no existe en
   * `doc`. Nunca recorre el documento completo.
   */
  update(doc: EditorDocument, targetIds: NodeId[]): void;
}

export function createRenderer(targetDocument: Document): Renderer {
  const elementById = new Map<NodeId, Element>();

  function tag(el: Element, node: { id: NodeId }): void {
    el.setAttribute(DATA_NODE_ATTR, node.id);
    elementById.set(node.id, el);
  }

  function purge(el: Element): void {
    const ownId = el.getAttribute(DATA_NODE_ATTR);
    if (ownId) elementById.delete(ownId);
    el.querySelectorAll(`[${DATA_NODE_ATTR}]`).forEach((descendant) => {
      const id = descendant.getAttribute(DATA_NODE_ATTR);
      if (id) elementById.delete(id);
    });
  }

  function siblingsOf(doc: EditorDocument, parentId: NodeId | null): EditorNode[] {
    if (parentId === null) return doc.root;
    const parent = findNode(doc.root, parentId);
    return parent && parent.type === 'element' ? parent.children : [];
  }

  function mount(doc: EditorDocument): void {
    elementById.clear();
    projectDocument(targetDocument, doc, tag);
    neutralizeMotion(targetDocument, targetDocument.body);
  }

  function update(doc: EditorDocument, targetIds: NodeId[]): void {
    Array.from(new Set(targetIds)).forEach((id) => {
      const oldEl = elementById.get(id);
      if (oldEl) {
        purge(oldEl);
        oldEl.remove();
      }

      const located = findNodeWithLocation(doc.root, id);
      if (!located) return; // el comando lo borró: ya no hay nada que insertar

      const fresh = renderNode(targetDocument, located.node, doc.assets, tag);
      if (!fresh) return; // p.ej. un RawNode cuyo html no produjo ningún elemento

      const container = located.parentId ? elementById.get(located.parentId) : targetDocument.body;
      if (!container) return;

      const siblings = siblingsOf(doc, located.parentId);
      const nextSibling = siblings[located.index + 1];
      const referenceEl = nextSibling ? (elementById.get(nextSibling.id) ?? null) : null;
      container.insertBefore(fresh, referenceEl);
      if (fresh.nodeType === fresh.ELEMENT_NODE) neutralizeMotion(targetDocument, fresh as Element);
    });
  }

  return { mount, update };
}
