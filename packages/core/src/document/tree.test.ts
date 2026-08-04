import { describe, expect, it } from 'vitest';
import type { ElementNode, Node, TextNode } from './types';
import { findNode, findNodeWithLocation, insertNodeAt, removeNodeById, updateNode } from './tree';

function el(id: string, children: Node[] = []): ElementNode {
  return { type: 'element', id, tag: 'div', attrs: {}, style: [], children };
}

function text(id: string, value: string): TextNode {
  return { type: 'text', id, value };
}

function sampleTree(): Node[] {
  return [el('a', [el('b', [text('c', 'hola')])]), el('d')];
}

describe('findNode', () => {
  it('encuentra un nodo a cualquier profundidad', () => {
    expect(findNode(sampleTree(), 'c')).toEqual(text('c', 'hola'));
  });

  it('devuelve null si no existe', () => {
    expect(findNode(sampleTree(), 'x')).toBeNull();
  });
});

describe('findNodeWithLocation', () => {
  it('reporta parentId e index para un nodo raíz', () => {
    expect(findNodeWithLocation(sampleTree(), 'd')).toEqual({ node: el('d'), parentId: null, index: 1 });
  });

  it('reporta parentId e index para un nodo anidado', () => {
    const located = findNodeWithLocation(sampleTree(), 'c');
    expect(located?.parentId).toBe('b');
    expect(located?.index).toBe(0);
  });

  it('devuelve null si no existe', () => {
    expect(findNodeWithLocation(sampleTree(), 'x')).toBeNull();
  });
});

describe('updateNode', () => {
  it('reemplaza solo el nodo indicado, preservando el resto por referencia', () => {
    const root = sampleTree();
    const next = updateNode(root, 'c', (node) => ({ ...(node as TextNode), value: 'chau' }));
    expect(next).not.toBe(root);
    expect(next[1]).toBe(root[1]); // la rama 'd' no cambió: misma referencia
    expect(findNode(next, 'c')).toEqual(text('c', 'chau'));
  });

  it('devuelve el mismo array si el id no existe', () => {
    const root = sampleTree();
    expect(updateNode(root, 'x', (node) => node)).toBe(root);
  });
});

describe('removeNodeById', () => {
  it('quita un nodo raíz', () => {
    const result = removeNodeById(sampleTree(), 'd');
    expect(result?.removed.id).toBe('d');
    expect(result?.root).toHaveLength(1);
  });

  it('quita un nodo anidado', () => {
    const result = removeNodeById(sampleTree(), 'c');
    expect(result?.removed.id).toBe('c');
    expect(findNode(result?.root ?? [], 'c')).toBeNull();
  });

  it('devuelve null si no existe', () => {
    expect(removeNodeById(sampleTree(), 'x')).toBeNull();
  });
});

describe('insertNodeAt', () => {
  it('inserta a nivel raíz en la posición indicada', () => {
    const next = insertNodeAt(sampleTree(), null, 1, el('nuevo'));
    expect(next.map((n) => n.id)).toEqual(['a', 'nuevo', 'd']);
  });

  it('inserta dentro de un padre anidado', () => {
    const next = insertNodeAt(sampleTree(), 'b', 1, el('nuevo'));
    const b = findNode(next, 'b') as ElementNode;
    expect(b.children.map((n) => n.id)).toEqual(['c', 'nuevo']);
  });

  it('recorta el índice a los límites válidos', () => {
    const next = insertNodeAt(sampleTree(), null, 99, el('nuevo'));
    expect(next.map((n) => n.id)).toEqual(['a', 'd', 'nuevo']);
  });

  it('no cambia nada si el padre no existe', () => {
    const root = sampleTree();
    expect(insertNodeAt(root, 'no-existe', 0, el('nuevo'))).toEqual(root);
  });
});
