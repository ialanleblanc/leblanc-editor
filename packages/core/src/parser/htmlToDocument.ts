import { SCHEMA_VERSION } from '../document/defaults';
import { ELEMENT_TAGS } from '../document/whitelist';
import { createIdGenerator } from '../document/createId';
import type { EditorDocument, RawHeadEntry } from '../document/types';
import { readAttrs, readStyle, walkChildren } from './walk';
import { extractTokens } from './parseTokens';

/**
 * HTML arbitrario → árbol normalizado (D1-D4). Lo no reconocido se
 * conserva como RawNode con su marcado intacto (D3): parser real
 * (DOMParser/jsdom), nunca expresiones regulares.
 */
export function htmlToDocument(html: string): EditorDocument {
  const parsed = new DOMParser().parseFromString(html, 'text/html');
  const nextId = createIdGenerator();

  const titleEl = parsed.head.querySelector('title');
  const title = titleEl?.textContent ?? '';
  const lang = parsed.documentElement.getAttribute('lang') ?? '';

  const { tokens, styleEl: tokensStyleEl } = extractTokens(parsed.head);

  const headExtras: RawHeadEntry[] = [];
  Array.from(parsed.head.children).forEach((child) => {
    if (child === titleEl || child === tokensStyleEl) return;
    headExtras.push({ id: nextId(), html: child.outerHTML });
  });

  const body = {
    attrs: readAttrs(parsed.body),
    style: readStyle(parsed.body),
  };

  const root = walkChildren(parsed.body, nextId, ELEMENT_TAGS);

  return {
    schemaVersion: SCHEMA_VERSION,
    meta: { title, lang },
    tokens,
    headExtras,
    body,
    root,
    aiPatches: [],
    assets: [],
  };
}
