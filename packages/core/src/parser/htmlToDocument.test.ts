import { describe, expect, it } from 'vitest';
import { htmlToDocument } from './htmlToDocument';

describe('htmlToDocument — casos sin title/lang', () => {
  it('usa string vacío cuando no hay <title>', () => {
    const doc = htmlToDocument('<!DOCTYPE html><html><head></head><body><p>hola</p></body></html>');
    expect(doc.meta.title).toBe('');
  });

  it('usa string vacío cuando <html> no declara lang', () => {
    const doc = htmlToDocument('<!DOCTYPE html><html><head><title>Sin lang</title></head><body></body></html>');
    expect(doc.meta.lang).toBe('');
  });
});

describe('htmlToDocument — estilo inline con !important', () => {
  it('conserva la prioridad !important en ElementNode.style', () => {
    const doc = htmlToDocument(
      '<!DOCTYPE html><html lang="es"><head><title>t</title></head><body><p style="color: red !important">hola</p></body></html>',
    );
    const [node] = doc.root;
    if (!node || node.type !== 'element') throw new Error('esperaba un ElementNode');
    expect(node.style).toContainEqual(['color', 'red !important']);
  });
});
