import Phaser from 'phaser';
import { dye, paletteOf } from '../game/dye';
import { type OutfitId, outfitOf } from '../game/outfits';
import { pack } from '../game/pack';
import type { Id } from '../game/people';
import type { Sheets } from './people';

export const sheetsOf = (scene: Phaser.Scene): Sheets => scene.cache.json.get('people') as Sheets;

/** Somebody on our side of the net or on theirs, as a sheet is called. */
export type Who = `${Id}-${'n' | 's'}` | 'everybody';
export const near = (id: Id): Who => `${id}-n`;
export const far = (id: Id): Who => `${id}-s`;

/** Asks for the people's sheets that are not here yet. In a scene's `preload` it waits for them. */
export function loadPeople(scene: Phaser.Scene, who: readonly Who[]): void {
  for (const w of who) if (!scene.textures.exists(`raw-${w}`)) scene.load.image(`raw-${w}`, `assets/people/${w}.png`);
}

/** Forgets a texture. Safari keeps the room of its canvas for a while after nobody needs it, unless it has no size. */
function drop(scene: Phaser.Scene, key: string): void {
  if (!scene.textures.exists(key)) return;
  const was: unknown = scene.textures.get(key).getSourceImage();
  scene.textures.remove(key);
  if (was instanceof HTMLCanvasElement) was.width = was.height = 0;
}

/** How wide a packed sheet is. */
const PACKED = 512;

/**
 * One person in an outfit, under a name of the scene's choosing. Most of a sheet is the air round them, and
 * a phone has little room for pictures, so what is kept is the frames without it, side by side.
 */
export function dress(scene: Phaser.Scene, who: Who, outfit: OutfitId, key: string): void {
  const s = sheetsOf(scene);
  const src = scene.textures.get(`raw-${who}`).getSourceImage() as HTMLImageElement;
  const full = document.createElement('canvas');
  full.width = src.width;
  full.height = src.height;
  const from = full.getContext('2d', { willReadFrequently: true })!;
  from.drawImage(src, 0, 0);
  const data = from.getImageData(0, 0, full.width, full.height);
  dye(data.data, paletteOf(outfitOf(outfit), s.regions));
  from.putImageData(data, 0, 0);
  const { places, height } = pack(data, s.w, s.h, PACKED);
  const canvas = document.createElement('canvas');
  canvas.width = PACKED;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  for (const p of places) if (p.w) ctx.drawImage(full, p.sx, p.sy, p.w, p.h, p.x, p.y, p.w, p.h);
  full.width = full.height = 0;
  drop(scene, key);
  const texture = scene.textures.addCanvas(key, canvas)!;
  places.forEach((p, i) => texture.add(i, 0, p.x, p.y, p.w || 1, p.h || 1)!.setTrim(s.w, s.h, p.sx % s.w, p.sy % s.h, p.w || 1, p.h || 1));
}

/** The four of a match in their outfits, ours on the near side of the net. Gives back what they are called. */
export function dressFour(scene: Phaser.Scene, people: readonly Id[], ours: OutfitId, theirs: OutfitId): string[] {
  return people.map((id, i) => {
    dress(scene, i < 2 ? near(id) : far(id), i < 2 ? ours : theirs, `p${i}`);
    return `p${i}`;
  });
}

/** Lets go of the pictures a match does not need. The scenes that do ask for them again. */
export function tidy(scene: Phaser.Scene): void {
  for (const key of scene.textures.getTextureKeys()) if (key.startsWith('everybody') || key.startsWith('raw-')) drop(scene, key);
}

/** The small sheet's frames of one of the three things people do on it, from the first of their row. */
export function extra(move: 'stand' | 'celebrate' | 'sad', seconds: number): number {
  const [from, n, ms] = move === 'stand' ? [0, 4, 240] : move === 'celebrate' ? [4, 6, 95] : [10, 2, 400];
  return from + (Math.floor((seconds * 1000) / ms) % n);
}
/** Where somebody's row begins, in a sheet with everybody in it. */
export const rowOf = (scene: Phaser.Scene, id: Id): number => sheetsOf(scene).everybody.order.indexOf(id) * sheetsOf(scene).everybody.cols;

/** Part of the small sheet, in an outfit. */
function dyed(scene: Phaser.Scene, id: Id, outfit: OutfitId, cols: number): HTMLCanvasElement {
  const s = sheetsOf(scene);
  const canvas = document.createElement('canvas');
  canvas.width = s.w * cols;
  canvas.height = s.h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(scene.textures.get('raw-everybody').getSourceImage() as HTMLImageElement, 0, -s.everybody.order.indexOf(id) * s.h);
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
  dye(data.data, paletteOf(outfitOf(outfit), s.regions));
  ctx.putImageData(data, 0, 0);
  return canvas;
}

/** One person off the small sheet, standing, jumping and sad, in an outfit. */
export function row(scene: Phaser.Scene, id: Id, outfit: OutfitId, key: string): void {
  const s = sheetsOf(scene);
  drop(scene, key);
  const texture = scene.textures.addCanvas(key, dyed(scene, id, outfit, s.everybody.cols))!;
  for (let i = 0; i < s.everybody.cols; i++) texture.add(i, 0, i * s.w, 0, s.w, s.h);
}

export const HEAD = { w: 24, h: 23, left: 46 } as const;
/** The heads of some people side by side, a frame each. Some are taller than others, and some have hats. */
export function heads(scene: Phaser.Scene, ids: readonly Id[], outfit: OutfitId, key: string): void {
  const canvas = document.createElement('canvas');
  canvas.width = HEAD.w * ids.length;
  canvas.height = HEAD.h;
  const ctx = canvas.getContext('2d')!;
  ids.forEach((id, i) => {
    const one = dyed(scene, id, outfit, 1);
    const top = crown(one);
    ctx.drawImage(one, HEAD.left, top, HEAD.w, HEAD.h, i * HEAD.w, 0, HEAD.w, HEAD.h);
    one.width = one.height = 0;
  });
  drop(scene, key);
  const texture = scene.textures.addCanvas(key, canvas)!;
  ids.forEach((_, i) => texture.add(i, 0, i * HEAD.w, 0, HEAD.w, HEAD.h));
}

/** The row over the first of somebody's head. */
export function crown(one: HTMLCanvasElement): number {
  const { data } = one.getContext('2d')!.getImageData(HEAD.left, 0, HEAD.w, one.height - HEAD.h);
  const first = data.findIndex((v, i) => i % 4 === 3 && v > 0);
  return Math.max(0, Math.floor(first / 4 / HEAD.w) - 1);
}
