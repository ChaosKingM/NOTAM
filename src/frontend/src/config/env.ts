interface SkyjosEnv {
  readonly VITE_MAPTILER_API_KEY?: string;
  readonly MAPTILER_API_KEY?: string;
}

const metaEnv = (import.meta.env ?? {}) as SkyjosEnv;

export const MAPTILER_API_KEY: string = (
  metaEnv.VITE_MAPTILER_API_KEY ||
  metaEnv.MAPTILER_API_KEY ||
  ''
).trim();

export type MapStyleName = 'basic' | 'hybrid';

export function getMapStyleUrl(styleName: MapStyleName): string {
  return `https://api.maptiler.com/maps/${styleName}/style.json?key=${encodeURIComponent(MAPTILER_API_KEY)}`;
}
