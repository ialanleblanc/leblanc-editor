import { describe, expect, it } from 'vitest';
import { createEmptyDocument } from '../document/defaults';
import { documentToHtml } from './documentToHtml';

describe('documentToHtml — casos límite', () => {
  it('no escribe atributo lang si doc.meta.lang está vacío', () => {
    const doc = createEmptyDocument();
    doc.meta.lang = '';
    const html = documentToHtml(doc);
    expect(html).not.toContain('<html lang=');
  });

  it('ignora una entrada de headExtras que no produce ningún elemento', () => {
    const doc = createEmptyDocument();
    doc.headExtras.push({ id: 'x', html: '<!-- solo un comentario -->' });
    const html = documentToHtml(doc);
    expect(html).not.toContain('solo un comentario');
  });

  it('ignora un RawNode de raíz que no produce ningún elemento', () => {
    const doc = createEmptyDocument();
    doc.root.push({ type: 'raw', id: 'r1', html: '' });
    const html = documentToHtml(doc);
    expect(html).toContain('<body></body>');
  });
});
