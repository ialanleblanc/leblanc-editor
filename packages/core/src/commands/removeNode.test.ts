import { describe, expect, it } from 'vitest';
import { removeNode } from './removeNode';
import { el, sampleDoc } from './testUtils';

describe('removeNode', () => {
  it('quita el nodo indicado', () => {
    const doc = sampleDoc([el('a'), el('b')]);
    const after = removeNode('a').apply(doc);
    expect(after.root.map((n) => n.id)).toEqual(['b']);
  });

  it('quita un nodo anidado', () => {
    const doc = sampleDoc([el('a', { children: [el('x'), el('y')] })]);
    const after = removeNode('x').apply(doc);
    const [a] = after.root;
    if (!a || a.type !== 'element') throw new Error('esperaba un ElementNode');
    expect(a.children.map((n) => n.id)).toEqual(['y']);
  });

  it('invert reinserta el nodo completo en la misma posición', () => {
    const before = sampleDoc([el('a'), el('b', { children: [el('x')] }), el('c')]);
    const command = removeNode('b');
    const after = command.apply(before);
    expect(command.invert(before).apply(after)).toEqual(before);
  });

  it('lanza si el nodo no existe', () => {
    expect(() => removeNode('no-existe').apply(sampleDoc([]))).toThrow();
  });
});
