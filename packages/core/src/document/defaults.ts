import type { EditorDocument, TokenSet } from './types';

export const SCHEMA_VERSION = 1;

/** Valores de fábrica, iguales a los de reference/prototipo.html. */
export const DEFAULT_TOKENS: TokenSet = {
  '--c-bg': '#ffffff',
  '--c-surface': '#f4f6fb',
  '--c-text': '#101426',
  '--c-muted': '#5b6478',
  '--c-primary': '#2f5bff',
  '--c-accent': '#0fbf9f',
  '--f-head': '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif',
  '--f-body': '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif',
  '--r': '14px',
  '--wrap': '1180px',
  '--scale': '1',
};

export function createEmptyDocument(): EditorDocument {
  return {
    schemaVersion: SCHEMA_VERSION,
    meta: { title: '', lang: 'es' },
    tokens: { ...DEFAULT_TOKENS },
    headExtras: [],
    body: { attrs: {}, style: [] },
    root: [],
    aiPatches: [],
    assets: [],
  };
}
