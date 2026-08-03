import { describe, expect, it } from 'vitest';
import { parseInlineFragment } from './parseInlineFragment';

describe('parseInlineFragment (D5)', () => {
  it('modela texto con formato mixto como children heterogéneos', () => {
    const nodes = parseInlineFragment('Antes <strong>fuerte</strong> después');
    expect(nodes.map((n) => n.type)).toEqual(['text', 'element', 'text']);
    const strong = nodes[1];
    if (!strong || strong.type !== 'element') throw new Error('esperaba un ElementNode');
    expect(strong.tag).toBe('strong');
    expect(strong.children).toEqual([expect.objectContaining({ type: 'text', value: 'fuerte' })]);
  });

  it('conserva un enlace inline como ElementNode', () => {
    const nodes = parseInlineFragment('<a href="#">enlace</a>');
    const node = nodes[0];
    if (!node || node.type !== 'element') throw new Error('esperaba un ElementNode');
    expect(node.tag).toBe('a');
    expect(node.attrs.href).toBe('#');
  });

  it('una etiqueta de bloque fuera del subconjunto inline cae a RawNode', () => {
    const nodes = parseInlineFragment('<div>bloque</div>');
    const node = nodes[0];
    if (!node) throw new Error('esperaba un nodo');
    expect(node.type).toBe('raw');
  });
});
