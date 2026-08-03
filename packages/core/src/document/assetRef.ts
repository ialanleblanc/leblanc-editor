const ASSET_REF_PREFIX = 'asset:';

/** D6: referencia estable a un Asset, usada en attrs (p.ej. `img.src`). */
export function toAssetRef(id: string): string {
  return `${ASSET_REF_PREFIX}${id}`;
}

export function parseAssetRef(value: string): string | null {
  return value.startsWith(ASSET_REF_PREFIX) ? value.slice(ASSET_REF_PREFIX.length) : null;
}
