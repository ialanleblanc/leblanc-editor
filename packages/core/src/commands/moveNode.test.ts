import { describe, expect, it } from 'vitest';
import { moveNode } from './moveNode';
import { el, sampleDoc } from './testUtils';

describe('moveNode', () => {
  it('mueve un nodo a otro padre', () => {
    const doc = sampleDoc([el('a', { children: [el('x')] }), el('b', { children: [] })]);
    const after = moveNode('x', 'b', 0).apply(doc);
    const a = after.root.find((n) => n.id === 'a');
    const b = after.root.find((n) => n.id === 'b');
    if (!a || a.type !== 'element' || !b || b.type !== 'element') throw new Error('esperaba ElementNode');
    expect(a.children).toEqual([]);
    expect(b.children.map((n) => n.id)).toEqual(['x']);
  });

  it('mueve dentro del mismo padre (newIndex es la posición ya sin el nodo)', () => {
    const doc = sampleDoc([el('a'), el('b'), el('c')]);
    const after = moveNode('a', null, 1).apply(doc);
    expect(after.root.map((n) => n.id)).toEqual(['b', 'a', 'c']);
  });

  it('invert vuelve a la posición y padre originales', () => {
    const before = sampleDoc([el('a', { children: [el('x')] }), el('b', { children: [] })]);
    const command = moveNode('x', 'b', 0);
    const after = command.apply(before);
    expect(command.invert(before).apply(after)).toEqual(before);
  });

  it('lanza si el nuevo padre no existe', () => {
    const doc = sampleDoc([el('x')]);
    expect(() => moveNode('x', 'no-existe', 0).apply(doc)).toThrow();
  });

  it('lanza si el nodo a mover no existe', () => {
    expect(() => moveNode('no-existe', null, 0).apply(sampleDoc([]))).toThrow();
  });
});
