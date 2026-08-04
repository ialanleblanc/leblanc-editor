import type { NodeId } from '../document/types';
import { DATA_NODE_ATTR } from '../document/constants';

/** Sube por el árbol hasta el primer elemento proyectado (data-node). */
export function nearestNodeId(el: Element | null): NodeId | null {
  return el?.closest(`[${DATA_NODE_ATTR}]`)?.getAttribute(DATA_NODE_ATTR) ?? null;
}

/**
 * Hit-testing sobre el iframe: qué nodo hay bajo un punto de la pantalla.
 * jsdom no implementa `elementFromPoint` (no calcula layout real) — la
 * cobertura de unidad real está en `nearestNodeId`; este wrapper lo prueba
 * el e2e de Playwright en M3, en un navegador de verdad.
 */
export function hitTest(doc: Document, x: number, y: number): NodeId | null {
  return nearestNodeId(doc.elementFromPoint(x, y));
}
