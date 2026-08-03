import { describe, expect, it } from 'vitest';
import { parseAssetRef, toAssetRef } from './assetRef';

describe('assetRef', () => {
  it('construye y reconoce una referencia asset:{id}', () => {
    const ref = toAssetRef('abc123');
    expect(ref).toBe('asset:abc123');
    expect(parseAssetRef(ref)).toBe('abc123');
  });

  it('devuelve null para un valor que no es una referencia', () => {
    expect(parseAssetRef('https://cdn.example.com/foto.jpg')).toBeNull();
    expect(parseAssetRef('data:image/png;base64,AAA')).toBeNull();
  });
});
