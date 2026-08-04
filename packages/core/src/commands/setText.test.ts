import { describe, expect, it } from 'vitest';
import { setText } from './setText';
import { el, sampleDoc, text } from './testUtils';

describe('setText', () => {
  it('reemplaza los children del nodo', () => {
    const doc = sampleDoc([el('p', { children: [text('t1', 'hola')] })]);
    const after = setText('p', [text('t2', 'chau')]).apply(doc);
    const [p] = after.root;
    if (!p || p.type !== 'element') throw new Error('esperaba un ElementNode');
    expect(p.children).toEqual([text('t2', 'chau')]);
  });

  it('invert restaura los children anteriores', () => {
    const before = sampleDoc([el('p', { children: [text('t1', 'hola')] })]);
    const command = setText('p', [text('t2', 'chau')]);
    const after = command.apply(before);
    expect(command.invert(before).apply(after)).toEqual(before);
  });

  it('declara targetIds y coalesceKey por nodo', () => {
    const command = setText('p', []);
    expect(command.targetIds).toEqual(['p']);
    expect(command.coalesceKey).toBe('setText:p');
  });

  it('lanza si el nodo no es un ElementNode', () => {
    const doc = sampleDoc([text('t1', 'hola')]);
    expect(() => setText('t1', []).apply(doc)).toThrow();
  });

  it('lanza si el nodo no existe', () => {
    expect(() => setText('no-existe', []).apply(sampleDoc([]))).toThrow();
  });
});
