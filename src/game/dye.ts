import type { Outfit } from './outfits';
import wardrobe from './wardrobe.json';

/**
 * Dresses the people. Their sheets have the outfit in no colours yet: such a pixel is solid, with a blue of
 * 255, its place on the outfit in red and the light on it in green (`tools/art/code_kit.py`). One sheet a
 * person does for all six outfits.
 */
const LINE = 32;
const INNER = 16;

type Colour = [number, number, number];
const rgb = (h: string): Colour => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as Colour;
const pack = ([r, g, b]: Colour): number => ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
const mix = (a: Colour, b: Colour, k: number): Colour => a.map((v, i) => Math.trunc(v * (1 - k) + b[i]! * k)) as Colour;

/** The places that are not the top: which of the outfit's tones they take. */
const PLACES: Readonly<Record<string, number>> = { s: 3, k: 4, h: 5, r: 6 };
/** How light falls on each of the seven (`SCALES` in code_kit.py). */
const SCALE = [0, 1, 0, 1, 1, 2, 3] as const;

/** For each place on an outfit, the colour of each light: 48 to a place. `regions` says which colour every pattern has there. */
export function paletteOf(o: Outfit, regions: readonly string[]): Uint32Array {
  const out = new Uint32Array(regions.length * 48);
  regions.forEach((r, i) => {
    const which = PLACES[r] ?? Number(r[o.pattern]);
    const tones = o.tones[which]!.map(rgb);
    const line = mix([0, 0, 0], tones[0]!, 0.55);
    wardrobe.bands.forEach((band, b) => {
      const lit = tones[band[SCALE[which]!]!]!;
      out[i * 48 + b] = pack(lit);
      out[i * 48 + INNER + b] = pack(mix(lit, line, 0.55));
    });
    out[i * 48 + LINE] = pack(line);
  });
  return out;
}

/** Colours the marked pixels in place. The machines this runs on all keep red first. */
export function dye(pixels: Uint8ClampedArray, palette: Uint32Array): void {
  const px = new Uint32Array(pixels.buffer, pixels.byteOffset, pixels.length >> 2);
  for (let i = 0; i < px.length; i++) {
    const p = px[i]!;
    const green = (p >>> 8) & 255;
    // Blue and alpha full, and the light in the last six bits of green. The first two are for more places than red can count.
    if (p >>> 16 !== 0xffff || green >= 192 || (green & 63) >= 48) continue;
    const c = palette[((green >> 6) * 256 + (p & 255)) * 48 + (green & 63)];
    if (c) px[i] = c;
  }
}
