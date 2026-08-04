import { describe, expect, it } from 'vitest';
import type { EditorDocument, Node } from '../document/types';
import { createEmptyDocument } from '../document/defaults';
import { insertNode } from './insertNode';
import { moveNode } from './moveNode';
import { removeNode } from './removeNode';
import { replaceSubtree } from './replaceSubtree';
import { setAttribute } from './setAttribute';
import { setStyle } from './setStyle';
import { setText } from './setText';
import { el, text } from './testUtils';

/**
 * DoD de M2 pide "property-based si puedes". No hay ninguna librería de
 * ese tipo en el repo (fast-check u otra) y añadirla es una dependencia
 * nueva (CLAUDE.md). En vez de bloquear el hito, se genera un lote de
 * documentos y comandos con un PRNG de semilla fija (sin dependencia) y
 * se repite la comprobación apply→invert sobre todos.
 */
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

function buildRandomTree(rand: () => number, prefix: string, depth: number): Node[] {
  const count = 1 + Math.floor(rand() * 3);
  const nodes: Node[] = [];
  for (let i = 0; i < count; i += 1) {
    const id = `${prefix}${i}`;
    if (depth > 0 && rand() > 0.4) {
      nodes.push(el(id, { children: buildRandomTree(rand, `${id}.`, depth - 1) }));
    } else if (rand() > 0.5) {
      nodes.push(el(id));
    } else {
      nodes.push(text(id, `texto-${id}`));
    }
  }
  return nodes;
}

function collectElementIds(nodes: Node[], acc: string[] = []): string[] {
  nodes.forEach((node) => {
    if (node.type === 'element') {
      acc.push(node.id);
      collectElementIds(node.children, acc);
    }
  });
  return acc;
}

const SCENARIOS = 40;
const rand = mulberry32(20260803);

describe('comandos — apply → invert vuelve exactamente al estado previo (semilla fija)', () => {
  for (let scenario = 0; scenario < SCENARIOS; scenario += 1) {
    it(`caso ${scenario}`, () => {
      const before: EditorDocument = { ...createEmptyDocument(), root: buildRandomTree(rand, `s${scenario}-`, 3) };
      const elementIds = collectElementIds(before.root);
      if (elementIds.length === 0) return;

      const targetIndex = Math.floor(rand() * elementIds.length);
      const targetId = elementIds[targetIndex];
      if (!targetId) return;
      const newId = `${targetId}-nuevo${scenario}`;
      const pick = Math.floor(rand() * 7);

      const command =
        pick === 0
          ? setText(targetId, [text(newId, 'nuevo')])
          : pick === 1
            ? setAttribute(targetId, 'data-x', String(rand()))
            : pick === 2
              ? setStyle(targetId, 'color', 'red')
              : pick === 3
                ? insertNode(targetId, 0, el(newId))
                : pick === 4
                  ? removeNode(targetId)
                  : pick === 5
                    ? moveNode(targetId, null, Math.floor(rand() * 3))
                    : replaceSubtree(targetId, el(newId));

      const after = command.apply(before);
      const undo = command.invert(before);
      expect(undo.apply(after)).toEqual(before);
    });
  }
});
