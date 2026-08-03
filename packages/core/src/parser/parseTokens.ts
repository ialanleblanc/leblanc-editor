import { DEFAULT_TOKENS } from '../document/defaults';
import { TOKENS_STYLE_ID } from '../document/constants';
import type { TokenSet } from '../document/types';
import { parseTokensFromCssText } from '../tokens';

/**
 * D7: reconoce el bloque de tokens únicamente por `id="le-tokens"`, nunca
 * por heurística de contenido — un `:root{...}` legítimo de la página
 * importada no debe confundirse con los tokens del editor.
 */
export function extractTokens(headEl: HTMLHeadElement): {
  tokens: TokenSet;
  styleEl: HTMLStyleElement | null;
} {
  const styleEl = headEl.querySelector<HTMLStyleElement>(`style#${TOKENS_STYLE_ID}`);
  const tokens: TokenSet = {
    ...DEFAULT_TOKENS,
    ...(styleEl ? parseTokensFromCssText(styleEl.textContent ?? '') : {}),
  };
  return { tokens, styleEl };
}
