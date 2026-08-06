import { KEEP_HIDDEN_ATTR, TOKENS_STYLE_ID } from '../document/constants';

const HIDING_TARGETS = ['opacity', 'transform', 'visibility', 'all'];

/**
 * Lee la declaración *tal cual fue escrita* (no la resuelta por cascada:
 * jsdom no expande el shorthand `transition`/`animation` en sus longhands
 * al calcular estilo computado, así que `getComputedStyle` no sirve aquí).
 * Devuelve si esta única declaración sugiere que algo, en teoría, revela
 * el elemento más adelante (transición/animación sobre una propiedad de
 * ocultamiento, o un fill-mode que retiene el fotograma inicial).
 */
function declarationSuggestsMechanism(style: CSSStyleDeclaration): boolean {
  const fillMode = style.animationFillMode;
  if (fillMode === 'both' || fillMode === 'backwards') return true;
  if (style.animation && style.animation !== 'none') return true;
  if (style.animationName && style.animationName !== 'none') return true;

  const transitionText = `${style.transition} ${style.transitionProperty}`;
  return HIDING_TARGETS.some((target) => transitionText.includes(target));
}

function collectStyleRules(targetDocument: Document): CSSStyleRule[] {
  const rules: CSSStyleRule[] = [];
  Array.from(targetDocument.styleSheets).forEach((sheet) => {
    const ownerId = (sheet.ownerNode as Element | null)?.id;
    if (ownerId === TOKENS_STYLE_ID) return;

    let cssRules: CSSRuleList;
    try {
      cssRules = sheet.cssRules;
    } catch {
      return; // hoja cross-origin: no aplica a un <style> propio de la página
    }

    Array.from(cssRules).forEach((rule) => {
      if ('selectorText' in rule && 'style' in rule) rules.push(rule as CSSStyleRule);
    });
  });
  return rules;
}

function hasHidingMechanism(el: Element, rules: CSSStyleRule[]): boolean {
  if (declarationSuggestsMechanism((el as HTMLElement).style)) return true;
  return rules.some((rule) => {
    if (!declarationSuggestsMechanism(rule.style)) return false;
    try {
      return el.matches(rule.selectorText);
    } catch {
      return false; // selector que el motor de matching no soporta
    }
  });
}

function isEffectivelyHidden(el: Element): boolean {
  const view = el.ownerDocument.defaultView;
  if (!view) return false;
  const computed = view.getComputedStyle(el);
  return parseFloat(computed.opacity) === 0 || computed.visibility === 'hidden';
}

/**
 * Neutraliza, solo en el DOM vivo del lienzo, los estados iniciales ocultos
 * de animaciones de entrada (scroll-reveal, fade-in...) que trae la propia
 * página importada — su JS (IntersectionObserver, etc.) nunca corre en modo
 * edición, así que sin esto el contenido queda invisible aunque el árbol lo
 * tenga completo. No muta `doc` ni afecta el HTML exportado: solo actúa
 * sobre elementos ya proyectados por `createRenderer`.
 *
 * Solo se neutraliza si (1) el elemento está oculto (opacity 0 o
 * visibility hidden) y (2) hay evidencia de que algo lo revela más
 * adelante (transición/animación declarada sobre esa propiedad, o
 * animation-fill-mode both/backwards) — un `opacity:0` puesto a mano sin
 * mecanismo (p. ej. desde el control "Opacidad" del panel Estilo) se deja
 * intacto. Un elemento con `data-le-keep-hidden` (en sí mismo o en un
 * ancestro) nunca se toca.
 */
export function neutralizeMotion(targetDocument: Document, root: Element): void {
  const rules = collectStyleRules(targetDocument);
  const elements = [root, ...Array.from(root.querySelectorAll('*'))];

  elements.forEach((el) => {
    if (el.closest(`[${KEEP_HIDDEN_ATTR}]`)) return;
    if (!isEffectivelyHidden(el)) return;
    if (!hasHidingMechanism(el, rules)) return;

    const style = (el as HTMLElement).style;
    style.setProperty('opacity', '1', 'important');
    style.setProperty('visibility', 'visible', 'important');
    style.setProperty('transform', 'none', 'important');
    style.setProperty('animation-play-state', 'paused', 'important');
  });
}
