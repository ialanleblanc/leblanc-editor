import { describe, expect, it } from 'vitest';
import { DEFAULT_TOKENS } from '../document/defaults';
import { parseTokensFromCssText, tokensToCssText } from './index';

describe('tokensToCssText / parseTokensFromCssText', () => {
  it('round-tripea el TokenSet por defecto', () => {
    const cssText = tokensToCssText(DEFAULT_TOKENS);
    expect(cssText).toContain(':root{');
    const parsed = parseTokensFromCssText(cssText);
    expect(parsed).toEqual(DEFAULT_TOKENS);
  });

  it('ignora custom properties que no son tokens conocidos', () => {
    const parsed = parseTokensFromCssText(':root{--c-primary:#ff0000;--algo-ajeno:1;}');
    expect(parsed['--c-primary']).toBe('#ff0000');
    expect(parsed).not.toHaveProperty('--algo-ajeno');
  });

  it('devuelve un objeto vacío si no hay regla :root', () => {
    expect(parseTokensFromCssText('.foo{color:red;}')).toEqual({});
  });

  it('devuelve un objeto vacío si el texto no produce ninguna regla', () => {
    expect(parseTokensFromCssText('')).toEqual({});
  });

  it('devuelve un objeto vacío si la primera regla no es un bloque de estilo', () => {
    expect(parseTokensFromCssText('@media screen { .x { color: red; } }')).toEqual({});
  });
});
