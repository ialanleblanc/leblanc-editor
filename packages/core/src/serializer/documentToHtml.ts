import type { EditorDocument } from '../document/types';
import { projectDocument } from './buildDom';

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
  projectDocument(outDoc, doc);
  return `<!DOCTYPE html>\n${outDoc.documentElement.outerHTML}`;
}
