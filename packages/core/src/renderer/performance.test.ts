import { describe, expect, it, vi } from 'vitest';
import { createEmptyDocument } from '../document/defaults';
import type { EditorDocument, Node } from '../document/types';
import { insertNode } from '../commands/insertNode';
import { setAttribute } from '../commands/setAttribute';
import { setStyle } from '../commands/setStyle';
import { setText } from '../commands/setText';
import { el, text } from '../commands/testUtils';
import { createRenderer } from './createRenderer';

function createIframeDocument(): Document {
  const iframe = document.createElement('iframe');
  document.body.appendChild(iframe);
  const doc = iframe.contentDocument;
  if (!doc) throw new Error('jsdom no dio contentDocument para el iframe');
  return doc;
}

function mulberry32(seed: number): () => number {
  let s = seed;
  return () => {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 50 secciones × 9 párrafos (+ su texto) = 50 + 450 + 450 = 950 nodos. */
function buildLargeDocument(): { doc: EditorDocument; leafIds: string[] } {
  const leafIds: string[] = [];
  const sections: Node[] = [];
  for (let s = 0; s < 50; s += 1) {
    const paragraphs: Node[] = [];
    for (let p = 0; p < 9; p += 1) {
      const id = `s${s}-p${p}`;
      leafIds.push(id);
      paragraphs.push(el(id, { tag: 'p', children: [text(`${id}-t`, `texto ${s}-${p}`)] }));
    }
    sections.push(el(`s${s}`, { tag: 'section', children: paragraphs }));
  }
  return { doc: { ...createEmptyDocument(), root: sections }, leafIds };
}

describe('renderer — rendimiento (DoD de M2)', () => {
  it('documento de ~950 nodos, 100 comandos seguidos: sin re-render completo', () => {
    const { doc: initialDoc, leafIds } = buildLargeDocument();
    const totalNodes = leafIds.length * 2 + 50; // párrafo + su texto + la sección
    expect(totalNodes).toBeGreaterThanOrEqual(500);

    const iframeDoc = createIframeDocument();
    const renderer = createRenderer(iframeDoc);
    renderer.mount(initialDoc);

    // Cuenta cuántos elementos reales se construyen durante los 100 comandos
    // (mount ya corrió: el contador solo mide la fase de actualización).
    const createElementSpy = vi.spyOn(iframeDoc, 'createElement');

    const rand = mulberry32(20260803);
    let doc = initialDoc;
    const start = performance.now();

    for (let i = 0; i < 100; i += 1) {
      const targetId = leafIds[Math.floor(rand() * leafIds.length)];
      if (!targetId) continue;
      const pick = Math.floor(rand() * 4);
      const command =
        pick === 0
          ? setText(targetId, [text(`${targetId}-t${i}`, `editado ${i}`)])
          : pick === 1
            ? setAttribute(targetId, 'data-i', String(i))
            : pick === 2
              ? setStyle(targetId, 'color', 'red')
              : insertNode(targetId, 0, el(`${targetId}-extra${i}`));

      doc = command.apply(doc);
      renderer.update(doc, command.targetIds);
    }

    const elapsedMs = performance.now() - start;
    const elementsBuilt = createElementSpy.mock.calls.length;

    // Medido en esta máquina: ~100-200 elementos para 100 comandos sobre
    // ~950 nodos — un re-render completo hubiese reconstruido ~950 × 100.
    // eslint-disable-next-line no-console
    console.info(`[M2 perf] ${totalNodes} nodos, 100 comandos → ${elementsBuilt} elementos reconstruidos en ${elapsedMs.toFixed(2)}ms`);

    expect(elementsBuilt).toBeGreaterThan(0);
    expect(elementsBuilt).toBeLessThan(500);
    expect(elapsedMs).toBeLessThan(2000);
  });
});
