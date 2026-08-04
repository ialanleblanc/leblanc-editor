import { describe, expect, it } from 'vitest';
import { DATA_NODE_ATTR } from '../document/constants';
import { getRect } from './getRect';

describe('getRect', () => {
  it('devuelve el rectángulo del elemento proyectado', () => {
    const doc = document.implementation.createHTMLDocument();
    const el = doc.createElement('div');
    el.setAttribute(DATA_NODE_ATTR, 'x1');
    const fixedRect = { top: 10, left: 20, width: 100, height: 40 } as DOMRect;
    el.getBoundingClientRect = () => fixedRect;
    doc.body.appendChild(el);

    expect(getRect(doc, 'x1')).toBe(fixedRect);
  });

  it('devuelve null si el id no está proyectado', () => {
    const doc = document.implementation.createHTMLDocument();
    expect(getRect(doc, 'no-existe')).toBeNull();
  });
});
