import type { Node, NodeId } from './types';

export interface NodeLocation {
  node: Node;
  parentId: NodeId | null;
  index: number;
}

/** Busca un nodo por id en cualquier profundidad del árbol. */
export function findNode(root: Node[], id: NodeId): Node | null {
  for (const node of root) {
    if (node.id === id) return node;
    if (node.type === 'element') {
      const found = findNode(node.children, id);
      if (found) return found;
    }
  }
  return null;
}

/**
 * Igual que findNode, pero además devuelve dónde está: el id de su padre
 * (`null` si vive directamente en `root`) y su índice entre hermanos.
 * Lo usa el renderer para saber junto a qué hermano insertar un nodo
 * reconstruido, sin que el comando tenga que llevar la cuenta.
 */
export function findNodeWithLocation(
  root: Node[],
  id: NodeId,
  parentId: NodeId | null = null,
): NodeLocation | null {
  for (let index = 0; index < root.length; index += 1) {
    const node = root[index];
    if (!node) continue;
    if (node.id === id) return { node, parentId, index };
    if (node.type === 'element') {
      const found = findNodeWithLocation(node.children, id, node.id);
      if (found) return found;
    }
  }
  return null;
}

/**
 * Reemplaza el nodo `id` por `updater(node)`. Copia inmutable solo de los
 * ancestros del nodo tocado; el resto del árbol se comparte por
 * referencia (D2: el renderer/las comparaciones de identidad se apoyan en
 * esto para saber qué subárboles no cambiaron).
 */
export function updateNode(root: Node[], id: NodeId, updater: (node: Node) => Node): Node[] {
  let changed = false;
  const next = root.map((node) => {
    if (node.id === id) {
      changed = true;
      return updater(node);
    }
    if (node.type === 'element') {
      const children = updateNode(node.children, id, updater);
      if (children !== node.children) {
        changed = true;
        return { ...node, children };
      }
    }
    return node;
  });
  return changed ? next : root;
}

/** Quita el nodo `id` de donde esté. `null` si no existe. */
export function removeNodeById(root: Node[], id: NodeId): { root: Node[]; removed: Node } | null {
  const index = root.findIndex((node) => node.id === id);
  if (index !== -1) {
    const removed = root[index];
    if (!removed) return null;
    const next = root.slice();
    next.splice(index, 1);
    return { root: next, removed };
  }

  for (let i = 0; i < root.length; i += 1) {
    const node = root[i];
    if (!node || node.type !== 'element') continue;
    const result = removeNodeById(node.children, id);
    if (result) {
      const next = root.slice();
      next[i] = { ...node, children: result.root };
      return { root: next, removed: result.removed };
    }
  }
  return null;
}

/**
 * Inserta `node` en `parentId` (`null` = nivel raíz) en la posición
 * `index` (se recorta a los límites válidos). Si `parentId` no existe en
 * el árbol, devuelve `root` sin tocar — el comando que lo llama es quien
 * decide si eso es un error.
 */
export function insertNodeAt(root: Node[], parentId: NodeId | null, index: number, node: Node): Node[] {
  if (parentId === null) {
    const next = root.slice();
    next.splice(clampIndex(index, next.length), 0, node);
    return next;
  }
  return root.map((current) => {
    if (current.id === parentId && current.type === 'element') {
      const children = current.children.slice();
      children.splice(clampIndex(index, children.length), 0, node);
      return { ...current, children };
    }
    if (current.type === 'element') {
      const children = insertNodeAt(current.children, parentId, index, node);
      if (children !== current.children) return { ...current, children };
    }
    return current;
  });
}

function clampIndex(index: number, length: number): number {
  return Math.max(0, Math.min(index, length));
}
