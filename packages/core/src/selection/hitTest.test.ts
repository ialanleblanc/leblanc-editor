import { describe, expect, it } from 'vitest';
import { DATA_NODE_ATTR } from '../document/constants';
import { hitTest, nearestNodeId } from './hitTest';

describe('nearestNodeId', () => {
  it('devuelve el id del propio elemento si lo tiene', () => {
    const el = document.createElement('div');
    el.setAttribute(DATA_NODE_ATTR, 'x1');
    expect(nearestNodeId(el)).toBe('x1');
  });

  it('sube hasta el ancestro más cercano con data-node', () => {
    const parent = document.createElement('div');
    parent.setAttribute(DATA_NODE_ATTR, 'padre');
    const span = document.createElement('span'); // sin data-node: un span dentro de un <p>, por ejemplo
    parent.appendChild(span);

    expect(nearestNodeId(span)).toBe('padre');
  });

  it('devuelve null si no hay ningún ancestro proyectado', () => {
    const el = document.createElement('div');
    expect(nearestNodeId(el)).toBeNull();
  });

  it('devuelve null si el elemento es null', () => {
    expect(nearestNodeId(null)).toBeNull();
  });
});

describe('hitTest', () => {
  it('delega en nearestNodeId sobre el resultado de elementFromPoint', () => {
    const doc = document.implementation.createHTMLDocument();
    const el = doc.createElement('div');
    el.setAttribute(DATA_NODE_ATTR, 'x1');
    doc.body.appendChild(el);
    doc.elementFromPoint = () => el;

    expect(hitTest(doc, 10, 10)).toBe('x1');
  });

  it('devuelve null si no hay ningún elemento en ese punto', () => {
    const doc = document.implementation.createHTMLDocument();
    doc.elementFromPoint = () => null;

    expect(hitTest(doc, 0, 0)).toBeNull();
  });
});
