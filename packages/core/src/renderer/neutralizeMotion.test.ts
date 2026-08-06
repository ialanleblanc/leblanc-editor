import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { DATA_NODE_ATTR } from '../document/constants';
import { htmlToDocument } from '../parser/htmlToDocument';
import { documentToHtml } from '../serializer/documentToHtml';
import { setAttribute } from '../commands/setAttribute';
import { createRenderer } from './createRenderer';

const FIXTURE_PATH = path.resolve(process.cwd(), 'reference/fixtures/landing-animaciones-scroll.html');

function createIframeDocument(): Document {
  const iframe = document.createElement('iframe');
  document.body.appendChild(iframe);
  const doc = iframe.contentDocument;
  if (!doc) throw new Error('jsdom no dio contentDocument para el iframe');
  return doc;
}

describe('neutralizeMotion — landing con animaciones de scroll importadas', () => {
  it('revela en el lienzo los estados ocultos que tienen mecanismo de animación', () => {
    const html = readFileSync(FIXTURE_PATH, 'utf-8');
    const doc = htmlToDocument(html);
    const iframeDoc = createIframeDocument();
    const renderer = createRenderer(iframeDoc);

    renderer.mount(doc);

    const h1 = iframeDoc.querySelector('h1');
    const p = iframeDoc.querySelector('p');
    const a = iframeDoc.querySelector('a');
    const badge = iframeDoc.querySelector('.badge');
    expect(h1 && iframeDoc.defaultView?.getComputedStyle(h1).opacity).toBe('1');
    expect(p && iframeDoc.defaultView?.getComputedStyle(p).opacity).toBe('1');
    expect(a && iframeDoc.defaultView?.getComputedStyle(a).opacity).toBe('1');
    expect(badge && iframeDoc.defaultView?.getComputedStyle(badge).opacity).toBe('1');
  });

  it('no toca un opacity:0 sin mecanismo de revelado (se asume intencional)', () => {
    const html = readFileSync(FIXTURE_PATH, 'utf-8');
    const doc = htmlToDocument(html);
    const iframeDoc = createIframeDocument();
    const renderer = createRenderer(iframeDoc);

    renderer.mount(doc);

    const marcaAgua = iframeDoc.querySelector('.marca-agua');
    expect(marcaAgua && iframeDoc.defaultView?.getComputedStyle(marcaAgua).opacity).toBe('0');
  });

  it('respeta data-le-keep-hidden aunque haya mecanismo de animación', () => {
    const html = readFileSync(FIXTURE_PATH, 'utf-8');
    const doc = htmlToDocument(html);
    const iframeDoc = createIframeDocument();
    const renderer = createRenderer(iframeDoc);

    renderer.mount(doc);

    const oculto = iframeDoc.querySelector('[data-le-keep-hidden]');
    expect(oculto && iframeDoc.defaultView?.getComputedStyle(oculto).opacity).toBe('0');
  });

  it('el export conserva los estados ocultos originales intactos', () => {
    const html = readFileSync(FIXTURE_PATH, 'utf-8');
    const doc = htmlToDocument(html);

    const exported = documentToHtml(doc, { forExport: true });

    expect(exported).toContain('opacity: 0');
    expect(exported).toContain('reveal');
    expect(exported).not.toContain('opacity: 1 !important');
  });

  it('update() también neutraliza el subárbol reconstruido, no solo mount()', () => {
    const html = readFileSync(FIXTURE_PATH, 'utf-8');
    const doc = htmlToDocument(html);
    const iframeDoc = createIframeDocument();
    const renderer = createRenderer(iframeDoc);

    renderer.mount(doc);
    const aId = iframeDoc.querySelector('a')?.getAttribute(DATA_NODE_ATTR);
    if (!aId) throw new Error('el fixture debería tener un <a> proyectado');

    const command = setAttribute(aId, 'data-tocado', 'si');
    const after = command.apply(doc);
    renderer.update(after, command.targetIds);

    const a = iframeDoc.querySelector('a');
    expect(a?.getAttribute('data-tocado')).toBe('si');
    expect(a && iframeDoc.defaultView?.getComputedStyle(a).opacity).toBe('1');
  });
});
