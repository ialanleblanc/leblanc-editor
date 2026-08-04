import type { NodeId } from '../document/types';
import { DATA_NODE_ATTR } from '../document/constants';

/**
 * Rectángulo del nodo, en coordenadas locales al iframe. El núcleo expone
 * las coordenadas; sumar el offset del propio iframe para dibujar el
 * overlay en la página del studio es trabajo de `apps/studio` (M3).
 */
export function getRect(doc: Document, id: NodeId): DOMRect | null {
  const el = doc.querySelector(`[${DATA_NODE_ATTR}="${id}"]`);
  return el ? el.getBoundingClientRect() : null;
}
