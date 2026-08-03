import type { Asset, EditorDocument, Node as EditorNode } from '../document/types';
import { parseAssetRef } from '../document/assetRef';
import { TOKENS_STYLE_ID } from '../document/constants';
import { tokensToCssText } from '../tokens';

export interface SerializeOptions {
  /**
   * Reservado para M7. Hoy no hay atributos internos que limpiar (llegan
   * con `data-node` en M2) ni runtime que inyectar: esa composición es del
   * exportador (M7), no del serializador, para no crear una dependencia de
   * workspace de `core` hacia `runtime` (ver docs/DECISIONES.md D1-D7 y
   * docs/ARQUITECTURA.md).
   */
  forExport?: boolean;
}

/** Árbol → HTML (D1-D7). Construye vía DOM real, nunca concatenando strings. */
export function documentToHtml(doc: EditorDocument, _options: SerializeOptions = {}): string {
  const outDoc = document.implementation.createHTMLDocument();
  outDoc.head.innerHTML = '';
  outDoc.body.innerHTML = '';
  if (doc.meta.lang) outDoc.documentElement.setAttribute('lang', doc.meta.lang);

  const titleEl = outDoc.createElement('title');
  titleEl.textContent = doc.meta.title;
  outDoc.head.appendChild(titleEl);

  const tokensStyle = outDoc.createElement('style');
  tokensStyle.id = TOKENS_STYLE_ID;
  tokensStyle.textContent = tokensToCssText(doc.tokens);
  outDoc.head.appendChild(tokensStyle);

  doc.headExtras.forEach((extra) => {
    const holder = outDoc.createElement('div');
    holder.innerHTML = extra.html;
    const el = holder.firstElementChild;
    if (el) outDoc.head.appendChild(el);
  });

  applyAttrs(outDoc.body, doc.body.attrs, doc.assets);
  applyStyle(outDoc.body, doc.body.style);

  doc.root.forEach((node) => {
    const rendered = renderNode(outDoc, node, doc.assets);
    if (rendered) outDoc.body.appendChild(rendered);
  });

  return `<!DOCTYPE html>\n${outDoc.documentElement.outerHTML}`;
}

function renderNode(outDoc: Document, node: EditorNode, assets: Asset[]): globalThis.Node | null {
  if (node.type === 'text') return outDoc.createTextNode(node.value);
  if (node.type === 'comment') return outDoc.createComment(node.value);
  if (node.type === 'raw') {
    const holder = outDoc.createElement('div');
    holder.innerHTML = node.html;
    return holder.firstElementChild ?? holder.firstChild;
  }
  const el = outDoc.createElement(node.tag);
  applyAttrs(el, node.attrs, assets);
  applyStyle(el, node.style);
  node.children.forEach((child) => {
    const renderedChild = renderNode(outDoc, child, assets);
    if (renderedChild) el.appendChild(renderedChild);
  });
  return el;
}

/** D6: resuelve referencias `asset:{id}` a los bytes reales del Asset. */
function applyAttrs(el: Element, attrs: Record<string, string>, assets: Asset[]): void {
  Object.entries(attrs).forEach(([name, rawValue]) => {
    const assetId = parseAssetRef(rawValue);
    const asset = assetId ? assets.find((candidate) => candidate.id === assetId) : undefined;
    el.setAttribute(name, asset ? asset.data : rawValue);
  });
}

function applyStyle(el: Element, style: [string, string][]): void {
  if (style.length === 0) return;
  el.setAttribute('style', style.map(([prop, value]) => `${prop}: ${value}`).join('; '));
}
