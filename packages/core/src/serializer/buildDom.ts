import type { Asset, ElementNode, EditorDocument, Node as EditorNode, RawNode } from '../document/types';
import { parseAssetRef } from '../document/assetRef';
import { TOKENS_STYLE_ID } from '../document/constants';
import { tokensToCssText } from '../tokens';

/**
 * Se llama con cada Element construido a partir de un ElementNode/RawNode
 * (TextNode/CommentNode no producen Element, no hay nada que taguear).
 * documentToHtml no lo usa; renderer/ lo usa para escribir data-node y
 * poblar su índice id → Element (ver serializer/documentToHtml.ts y
 * renderer/createRenderer.ts).
 */
export type OnElement = (el: Element, node: ElementNode | RawNode) => void;

/** Construye el subárbol DOM de un Node. Nunca concatena strings (D3). */
export function renderNode(
  outDoc: Document,
  node: EditorNode,
  assets: Asset[],
  onElement?: OnElement,
): globalThis.Node | null {
  if (node.type === 'text') return outDoc.createTextNode(node.value);
  if (node.type === 'comment') return outDoc.createComment(node.value);
  if (node.type === 'raw') {
    const holder = outDoc.createElement('div');
    holder.innerHTML = node.html;
    const el = holder.firstElementChild;
    if (el) onElement?.(el, node);
    return el ?? holder.firstChild;
  }
  const el = outDoc.createElement(node.tag);
  applyAttrs(el, node.attrs, assets);
  applyStyle(el, node.style);
  onElement?.(el, node);
  node.children.forEach((child) => {
    const renderedChild = renderNode(outDoc, child, assets, onElement);
    if (renderedChild) el.appendChild(renderedChild);
  });
  return el;
}

/** D6: resuelve referencias `asset:{id}` a los bytes reales del Asset. */
export function applyAttrs(el: Element, attrs: Record<string, string>, assets: Asset[]): void {
  Object.entries(attrs).forEach(([name, rawValue]) => {
    const assetId = parseAssetRef(rawValue);
    const asset = assetId ? assets.find((candidate) => candidate.id === assetId) : undefined;
    el.setAttribute(name, asset ? asset.data : rawValue);
  });
}

export function applyStyle(el: Element, style: [string, string][]): void {
  if (style.length === 0) return;
  el.setAttribute('style', style.map(([prop, value]) => `${prop}: ${value}`).join('; '));
}

/**
 * Construye <head> y <body> de `outDoc` a partir de `doc`. La usan
 * documentToHtml (sobre un Document nuevo, para volcarlo a string) y
 * renderer/createRenderer (sobre el Document del iframe, en vivo).
 */
export function projectDocument(outDoc: Document, doc: EditorDocument, onElement?: OnElement): void {
  outDoc.head.innerHTML = '';
  outDoc.body.innerHTML = '';
  if (doc.meta.lang) outDoc.documentElement.setAttribute('lang', doc.meta.lang);
  else outDoc.documentElement.removeAttribute('lang');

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
    const rendered = renderNode(outDoc, node, doc.assets, onElement);
    if (rendered) outDoc.body.appendChild(rendered);
  });
}
