import { describe, expect, it } from 'vitest';
import { createEmptyDocument } from '../document/defaults';
import { DATA_NODE_ATTR, TOKENS_STYLE_ID } from '../document/constants';
import type { EditorDocument } from '../document/types';
import { insertNode } from '../commands/insertNode';
import { moveNode } from '../commands/moveNode';
import { removeNode } from '../commands/removeNode';
import { setAttribute } from '../commands/setAttribute';
import { setText } from '../commands/setText';
import { el, text } from '../commands/testUtils';
import { createRenderer } from './createRenderer';

function createIframeDocument(): Document {
  const iframe = document.createElement('iframe');
  document.body.appendChild(iframe);
  const doc = iframe.contentDocument;
  if (!doc) throw new Error('jsdom no dio contentDocument para el iframe');
  return doc;
}

describe('createRenderer — mount', () => {
  it('proyecta el árbol con data-node y los tokens en <head>', () => {
    const iframeDoc = createIframeDocument();
    const renderer = createRenderer(iframeDoc);
    const doc: EditorDocument = {
      ...createEmptyDocument(),
      root: [el('p', { tag: 'p', children: [text('t1', 'hola')] })],
    };

    renderer.mount(doc);

    expect(iframeDoc.querySelector(`#${TOKENS_STYLE_ID}`)).not.toBeNull();
    const p = iframeDoc.querySelector(`[${DATA_NODE_ATTR}="p"]`);
    expect(p?.tagName.toLowerCase()).toBe('p');
    expect(p?.textContent).toBe('hola');
  });
});

describe('createRenderer — update', () => {
  function setup() {
    const iframeDoc = createIframeDocument();
    const renderer = createRenderer(iframeDoc);
    const doc: EditorDocument = {
      ...createEmptyDocument(),
      root: [el('a', { children: [text('ta', 'uno')] }), el('b', { children: [] })],
    };
    renderer.mount(doc);
    return { iframeDoc, renderer, doc };
  }

  it('setText reconstruye solo ese nodo', () => {
    const { iframeDoc, renderer, doc } = setup();
    const command = setText('a', [text('ta2', 'dos')]);
    const after = command.apply(doc);
    renderer.update(after, command.targetIds);

    const a = iframeDoc.querySelector(`[${DATA_NODE_ATTR}="a"]`);
    expect(a?.textContent).toBe('dos');
  });

  it('setAttribute refresca los atributos del elemento', () => {
    const { iframeDoc, renderer, doc } = setup();
    const command = setAttribute('a', 'class', 'card');
    const after = command.apply(doc);
    renderer.update(after, command.targetIds);

    expect(iframeDoc.querySelector(`[${DATA_NODE_ATTR}="a"]`)?.getAttribute('class')).toBe('card');
  });

  it('insertNode agrega el elemento en la posición correcta', () => {
    const { iframeDoc, renderer, doc } = setup();
    const command = insertNode(null, 1, el('nuevo'));
    const after = command.apply(doc);
    renderer.update(after, command.targetIds);

    const ids = Array.from(iframeDoc.body.children).map((c) => c.getAttribute(DATA_NODE_ATTR));
    expect(ids).toEqual(['a', 'nuevo', 'b']);
  });

  it('removeNode quita el elemento del DOM', () => {
    const { iframeDoc, renderer, doc } = setup();
    const command = removeNode('a');
    const after = command.apply(doc);
    renderer.update(after, command.targetIds);

    expect(iframeDoc.querySelector(`[${DATA_NODE_ATTR}="a"]`)).toBeNull();
    expect(Array.from(iframeDoc.body.children).map((c) => c.getAttribute(DATA_NODE_ATTR))).toEqual(['b']);
  });

  it('moveNode reubica el elemento existente sin tocar el contenedor destino', () => {
    const { iframeDoc, renderer, doc } = setup();
    const bBefore = iframeDoc.querySelector(`[${DATA_NODE_ATTR}="b"]`);
    const command = moveNode('a', 'b', 0);
    const after = command.apply(doc);
    renderer.update(after, command.targetIds);

    const b = iframeDoc.querySelector(`[${DATA_NODE_ATTR}="b"]`);
    expect(b).toBe(bBefore);
    expect(b?.querySelector(`[${DATA_NODE_ATTR}="a"]`)).not.toBeNull();
    expect(Array.from(iframeDoc.body.children).some((c) => c.getAttribute(DATA_NODE_ATTR) === 'a')).toBe(false);
  });

  it('un id que ya no existe en el documento no rompe update', () => {
    const { renderer, doc } = setup();
    expect(() => renderer.update(doc, ['no-existe'])).not.toThrow();
  });
});
