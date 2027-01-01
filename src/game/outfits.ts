import wardrobe from './wardrobe.json';

/** The six outfits. They are looks and nothing else: nobody plays better in one. */
export type OutfitId = keyof typeof wardrobe.outfits;
export const OUTFITS = Object.keys(wardrobe.outfits) as OutfitId[];

export interface Outfit {
  /** Which of the three colours of the top goes where (`regions` in people.json). */
  pattern: number;
  /** The edge of the racket, which is also the pair's colour on the board. */
  colour: string;
  /** Tones, dark to light: the top's A, B and C, the shorts, the skirt, the visor and the racket. */
  tones: readonly (readonly string[])[];
}
export const outfitOf = (o: OutfitId): Outfit => wardrobe.outfits[o];
export const colourOf = (o: OutfitId): number => parseInt(outfitOf(o).colour.slice(1), 16);
