import { describe, expect, it } from 'vitest';
import { setStyle } from './setStyle';
import { el, sampleDoc } from './testUtils';

describe('setStyle', () => {
  it('añade una declaración nueva', () => {
    const doc = sampleDoc([el('a')]);
    const after = setStyle('a', 'color', 'red').apply(doc);
    const [a] = after.root;
    if (!a || a.type !== 'element') throw new Error('esperaba un ElementNode');
    expect(a.style).toEqual([['color', 'red']]);
  });

  it('sustituye una declaración existente para la misma propiedad', () => {
    const doc = sampleDoc([el('a', { style: [['color', 'red']] })]);
    const after = setStyle('a', 'color', 'blue').apply(doc);
    const [a] = after.root;
    if (!a || a.type !== 'element') throw new Error('esperaba un ElementNode');
    expect(a.style).toEqual([['color', 'blue']]);
  });

  it('quita la declaración con value: null', () => {
    const doc = sampleDoc([el('a', { style: [['color', 'red']] })]);
    const after = setStyle('a', 'color', null).apply(doc);
    const [a] = after.root;
    if (!a || a.type !== 'element') throw new Error('esperaba un ElementNode');
    expect(a.style).toEqual([]);
  });

  it('invert restaura la declaración anterior', () => {
    const before = sampleDoc([el('a', { style: [['color', 'red']] })]);
    const command = setStyle('a', 'color', 'blue');
    const after = command.apply(before);
    expect(command.invert(before).apply(after)).toEqual(before);
  });

  it('coalesceKey es por nodo y propiedad', () => {
    expect(setStyle('a', 'color', 'red').coalesceKey).toBe('setStyle:a:color');
  });
});
