/** id del <style> de head que guarda los tokens de marca (D1, D7). */
export const TOKENS_STYLE_ID = 'le-tokens';

/** Atributo que el renderer escribe en cada elemento proyectado (M2). */
export const DATA_NODE_ATTR = 'data-node';

/** Escape hatch: un elemento (o ancestro) con este atributo nunca se
 * neutraliza en modo edición, aunque su ocultamiento parezca animado. */
export const KEEP_HIDDEN_ATTR = 'data-le-keep-hidden';
