import { describe, expect, it } from 'vitest';
import { replaceSubtree } from './replaceSubtree';
import { el, sampleDoc } from './testUtils';

describe('replaceSubtree', () => {
  it('reemplaza el nodo, incluso con un id distinto', () => {
    const doc = sampleDoc([el('x'), el('a'), el('y')]);
    const after = replaceSubtree('a', el('a2')).apply(doc);
    expect(after.root.map((n) => n.id)).toEqual(['x', 'a2', 'y']);
  });

  it('invert restaura el nodo original en la misma posición', () => {
    const before = sampleDoc([el('x'), el('a', { attrs: { class: 'card' } }), el('y')]);
    const command = replaceSubtree('a', el('a2'));
    const after = command.apply(before);
    expect(command.invert(before).apply(after)).toEqual(before);
  });

  it('targetIds incluye el id viejo y el nuevo', () => {
    expect(replaceSubtree('a', el('a2')).targetIds).toEqual(['a', 'a2']);
  });

  it('lanza si el nodo a reemplazar no existe', () => {
    expect(() => replaceSubtree('no-existe', el('a2')).apply(sampleDoc([]))).toThrow();
  });
});
