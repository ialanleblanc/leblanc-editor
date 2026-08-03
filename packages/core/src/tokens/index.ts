import type { TokenSet } from '../document/types';
import { DEFAULT_TOKENS } from '../document/defaults';

export const TOKEN_KEYS = Object.keys(DEFAULT_TOKENS) as (keyof TokenSet)[];

export function tokensToCssText(tokens: TokenSet): string {
  const declarations = TOKEN_KEYS.map((key) => `${key}:${tokens[key]}`).join(';');
  return `:root{${declarations};}`;
}

/**
 * Parsea un bloque `:root{...}` con un motor CSS real (vía un <style>
 * temporal en el `document` ambiente) en vez de expresiones regulares —
 * misma exigencia que D3 para el parser de HTML.
 */
export function parseTokensFromCssText(cssText: string): Partial<TokenSet> {
  const probe = document.createElement('style');
  probe.textContent = cssText;
  document.head.appendChild(probe);
  try {
    const rule = probe.sheet?.cssRules[0];
    if (!rule || !('style' in rule)) return {};
    const declaration = (rule as CSSStyleRule).style;
    const result: Partial<TokenSet> = {};
    for (const key of TOKEN_KEYS) {
      const value = declaration.getPropertyValue(key).trim();
      if (value) result[key] = value;
    }
    return result;
  } finally {
    probe.remove();
  }
}
