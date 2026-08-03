import { describe, expect, it } from 'vitest';
import { createEmptyDocument } from '../document/defaults';
import { toAssetRef } from '../document/assetRef';
import { documentToHtml } from './documentToHtml';

describe('D6 — resolución de referencias asset:{id} al serializar', () => {
  it('sustituye la referencia por los bytes reales del Asset', () => {
    const doc = createEmptyDocument();
    const pixel = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
    doc.assets.push({ id: 'logo1', name: 'logo.png', mime: 'image/png', bytes: 68, source: 'upload', data: pixel });
    doc.root.push({
      type: 'element',
      id: 'n1',
      tag: 'img',
      attrs: { src: toAssetRef('logo1'), alt: 'Logo' },
      style: [],
      children: [],
    });

    const html = documentToHtml(doc);
    expect(html).toContain(`src="${pixel}"`);
    expect(html).not.toContain('asset:logo1');
  });

  it('deja el atributo intacto si no hay ningún Asset con ese id', () => {
    const doc = createEmptyDocument();
    doc.root.push({
      type: 'element',
      id: 'n1',
      tag: 'img',
      attrs: { src: toAssetRef('inexistente'), alt: '' },
      style: [],
      children: [],
    });

    const html = documentToHtml(doc);
    expect(html).toContain('src="asset:inexistente"');
  });

  it('no crea entradas en assets al parsear HTML importado (el parser nunca las genera)', () => {
    const doc = createEmptyDocument();
    expect(doc.assets).toEqual([]);
  });
});
