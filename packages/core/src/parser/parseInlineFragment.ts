import { INLINE_TAGS } from '../document/whitelist';
import { createIdGenerator } from '../document/createId';
import type { Node as EditorNode } from '../document/types';
import { walkChildren } from './walk';

/**
 * D5: mismo recorrido de nodos que htmlToDocument, acotado al subconjunto
 * inline. Lo reutiliza el `setText` de M2 al cerrar la edición en línea y
 * el manejo de `paste`; aquí solo se deja lista la pieza compartida.
 */
export function parseInlineFragment(html: string): EditorNode[] {
  const container = document.createElement('div');
  container.innerHTML = html;
  const nextId = createIdGenerator();
  return walkChildren(container, nextId, INLINE_TAGS);
}
