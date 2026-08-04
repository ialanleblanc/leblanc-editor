import { describe, expect, it } from 'vitest';
import { setAttribute } from './setAttribute';
import { el, sampleDoc } from './testUtils';

describe('setAttribute', () => {
  it('fija un atributo nuevo', () => {
    const doc = sampleDoc([el('a')]);
    const after = setAttribute('a', 'href', '#contacto').apply(doc);
    const [a] = after.root;
    if (!a || a.type !== 'element') throw new Error('esperaba un ElementNode');
    expect(a.attrs.href).toBe('#contacto');
  });

  it('quita el atributo con value: null', () => {
    const doc = sampleDoc([el('a', { attrs: { href: '#x' } })]);
    const after = setAttribute('a', 'href', null).apply(doc);
    const [a] = after.root;
    if (!a || a.type !== 'element') throw new Error('esperaba un ElementNode');
    expect(a.attrs).not.toHaveProperty('href');
  });

  it('invert restaura el valor anterior, incluida su ausencia', () => {
    const before = sampleDoc([el('a')]);
    const command = setAttribute('a', 'href', '#nuevo');
    const after = command.apply(before);
    expect(command.invert(before).apply(after)).toEqual(before);
  });

  it('invert de una eliminación vuelve a poner el valor', () => {
    const before = sampleDoc([el('a', { attrs: { href: '#x' } })]);
    const command = setAttribute('a', 'href', null);
    const after = command.apply(before);
    expect(command.invert(before).apply(after)).toEqual(before);
  });

  it('no declara coalesceKey', () => {
    expect(setAttribute('a', 'href', '#x').coalesceKey).toBeUndefined();
  });
});
