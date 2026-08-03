import { describe, expect, it } from 'vitest';
import { createEmptyDocument } from './defaults';
import { normalizeDocument } from './normalize';

describe('normalizeDocument', () => {
  it('descarta el id de aiPatches y assets, conservando el resto', () => {
    const doc = createEmptyDocument();
    doc.aiPatches.push({
      id: 'p1',
      targetId: null,
      prompt: 'anima el titular',
      promptVersion: 'v1',
      css: '.ai-x{color:red}',
      js: '',
      createdAt: '2026-08-01T00:00:00.000Z',
      active: true,
    });
    doc.assets.push({ id: 'a1', name: 'logo.png', mime: 'image/png', bytes: 10, source: 'upload', data: 'data:;base64,AA' });

    const normalized = normalizeDocument(doc) as { aiPatches: unknown[]; assets: unknown[] };

    expect(normalized.aiPatches).toEqual([
      {
        targetId: null,
        prompt: 'anima el titular',
        promptVersion: 'v1',
        css: '.ai-x{color:red}',
        js: '',
        createdAt: '2026-08-01T00:00:00.000Z',
        active: true,
      },
    ]);
    expect(normalized.assets).toEqual([
      { name: 'logo.png', mime: 'image/png', bytes: 10, source: 'upload', data: 'data:;base64,AA' },
    ]);
  });
});
