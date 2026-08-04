import { describe, expect, it } from 'vitest';
import { insertNode } from './insertNode';
import { el, sampleDoc } from './testUtils';

describe('insertNode', () => {
  it('inserta en la posición indicada, a nivel raíz', () => {
    const doc = sampleDoc([el('a'), el('b')]);
    const after = insertNode(null, 1, el('nuevo')).apply(doc);
    expect(after.root.map((n) => n.id)).toEqual(['a', 'nuevo', 'b']);
  });

  it('inserta dentro de un padre existente', () => {
    const doc = sampleDoc([el('a', { children: [el('x')] })]);
    const after = insertNode('a', 0, el('nuevo')).apply(doc);
    const [a] = after.root;
    if (!a || a.type !== 'element') throw new Error('esperaba un ElementNode');
    expect(a.children.map((n) => n.id)).toEqual(['nuevo', 'x']);
  });

  it('invert quita exactamente el nodo insertado', () => {
    const before = sampleDoc([el('a')]);
    const command = insertNode(null, 1, el('nuevo'));
    const after = command.apply(before);
    expect(command.invert(before).apply(after)).toEqual(before);
  });

  it('lanza si el padre no existe', () => {
    const doc = sampleDoc([]);
    expect(() => insertNode('no-existe', 0, el('nuevo')).apply(doc)).toThrow();
  });

  it('targetIds es el id del nodo insertado', () => {
    expect(insertNode(null, 0, el('nuevo')).targetIds).toEqual(['nuevo']);
  });
});
