import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { normalizeDocument } from '../document/normalize';
import { htmlToDocument } from './htmlToDocument';
import { documentToHtml } from '../serializer/documentToHtml';

const FIXTURES_DIR = path.resolve(process.cwd(), 'reference/fixtures');

const FIXTURES = [
  'prototipo.html',
  'landing-tabla-details.html',
  'landing-svg.html',
  'landing-comentarios-script.html',
  'body-con-atributos.html',
  'head-con-estilos-propios.html',
  'landing-animaciones-scroll.html',
];

describe('round-trip: parsear → serializar → volver a parsear', () => {
  it.each(FIXTURES)('%s produce un árbol normalizado equivalente', (fixture) => {
    const html = readFileSync(path.join(FIXTURES_DIR, fixture), 'utf-8');

    const firstPass = htmlToDocument(html);
    const serialized = documentToHtml(firstPass);
    const secondPass = htmlToDocument(serialized);

    expect(normalizeDocument(secondPass)).toEqual(normalizeDocument(firstPass));
  });
});

describe('D7 — casos concretos', () => {
  it('conserva los atributos y el estilo de <body>', () => {
    const html = readFileSync(path.join(FIXTURES_DIR, 'body-con-atributos.html'), 'utf-8');
    const doc = htmlToDocument(html);

    expect(doc.body.attrs.class).toBe('theme-noche');
    expect(doc.body.attrs['data-theme']).toBe('noche');
    expect(doc.body.style).toContainEqual(['scroll-behavior', 'smooth']);
    expect(doc.body.style).toContainEqual(['background', 'rgb(12, 14, 20)']);
  });

  it('conserva el <style> propio de la página como headExtra, aparte de los tokens', () => {
    const html = readFileSync(path.join(FIXTURES_DIR, 'head-con-estilos-propios.html'), 'utf-8');
    const doc = htmlToDocument(html);

    expect(doc.tokens['--c-primary']).toBe('#2f5bff');
    const ownStyle = doc.headExtras.find((entry) => entry.html.includes('reset mínimo generado por Claude'));
    expect(ownStyle).toBeDefined();
    expect(ownStyle?.html).toContain('.btn {');
  });
});
