/**
 * D1 + D4 (docs/DECISIONES.md): etiquetas que se modelan como ElementNode.
 * Cualquier otra etiqueta cae a RawNode con su marcado intacto.
 */
export const ELEMENT_TAGS: readonly string[] = [
  // D1
  'section',
  'div',
  'header',
  'nav',
  'footer',
  'main',
  'article',
  'aside',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'p',
  'span',
  'a',
  'img',
  'ul',
  'ol',
  'li',
  'button',
  // D4
  'details',
  'summary',
  'input',
  'textarea',
  'hr',
  'iframe',
  'form',
  'label',
  'select',
  'option',
  'figure',
  'figcaption',
  'blockquote',
  'cite',
  'picture',
  'source',
  'strong',
  'em',
  'b',
  'i',
  'br',
  'small',
];

/**
 * D5: subconjunto inline permitido dentro de un nodo "de texto" editable en
 * línea. Contenedores de bloque (div, section, ul, li...) nunca son inline.
 */
export const INLINE_TAGS: readonly string[] = ['strong', 'em', 'b', 'i', 'a', 'span', 'small', 'br'];
