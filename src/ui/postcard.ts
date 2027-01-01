import { SHOWN_ADDRESS } from '../config';
import { THIN_SPACE, splitAccents } from '../game/accents';
import { dye, paletteOf } from '../game/dye';
import { type OutfitId, outfitOf } from '../game/outfits';
import { type Id, personOf } from '../game/people';
import { LAST } from '../game/run';
import type { RunEnd } from '../game/share';
import { points } from '../game/share';
import { STICKER_COLUMNS, STICKER_SIDE } from '../game/stickers';
import { LANG, STR } from '../strings';
import type { Sheets } from '../views/people';
import { HEAD, crown } from '../views/wardrobe';

/**
 * The pictures that get shared, painted on a plain canvas so that they can leave the page as a
 * file: the postcard of a run, the card of one sticker, and the key art for the game itself.
 * Pixel art is enlarged by whole numbers; the lettering is the frame's own fonts.
 */
const SIDE = 1080;
const PX = 4; // screen pixels of the card per game pixel
const PAPER = '#f7f1e3';
const INK = '#2a2340';
const FADED = '#8a7f6a';
const RED = '#cf3340';
const images = new Map<string, Promise<HTMLImageElement>>();

function load(path: string): Promise<HTMLImageElement> {
  let wait = images.get(path);
  if (!wait) {
    wait = new Promise((resolve, reject) => {
      const im = new Image();
      im.addEventListener('load', () => resolve(im), { once: true });
      im.addEventListener('error', () => reject(new Error(`no picture at ${path}`)), { once: true });
      im.src = import.meta.env.BASE_URL + path;
    });
    images.set(path, wait);
  }
  return wait;
}

/** The fonts are the frame's and may not have been used yet, so a canvas has to ask for them. */
async function fonts(): Promise<void> {
  try {
    await Promise.all([document.fonts.load('80px Lobster'), document.fonts.load('24px "Press Start 2P"')]);
  } catch {
    // the browser's own letters will do
  }
}

function sheet(): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  canvas.width = SIDE;
  canvas.height = SIDE;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, SIDE, SIDE);
  ctx.strokeStyle = '#e4dac3';
  ctx.lineWidth = 4;
  ctx.strokeRect(22, 22, SIDE - 44, SIDE - 44);
  ctx.textBaseline = 'alphabetic';
  return { canvas, ctx };
}

function script(ctx: CanvasRenderingContext2D, size: number): void {
  ctx.font = `${size}px Lobster, cursive`;
}

function pixel(ctx: CanvasRenderingContext2D, size: number): void {
  ctx.font = `${size}px "Press Start 2P", monospace`;
}

/** How wide `letters` writes a text in the pixel font: a narrow space is half a letter. */
function lettersWidth(ctx: CanvasRenderingContext2D, text: string): number {
  const parts = splitAccents(text).plain.split(THIN_SPACE);
  return parts.reduce((sum, part) => sum + ctx.measureText(part).width, 0) + ((parts.length - 1) * parseFloat(ctx.font)) / 2;
}

/**
 * Writes in the pixel font where `fillText` would, for words that may have an accented capital
 * or a narrow space, neither of which the font draws well (src/game/accents.ts): the capital is
 * written plain and its accent painted above it, in squares the size of the font's own pixels.
 */
function letters(ctx: CanvasRenderingContext2D, text: string, x: number, y: number): void {
  const align = ctx.textAlign;
  const unit = parseFloat(ctx.font) / 8;
  const { plain, accents } = splitAccents(text);
  let at = align === 'center' ? x - lettersWidth(ctx, text) / 2 : align === 'right' ? x - lettersWidth(ctx, text) : x;
  ctx.textAlign = 'left';
  let done = 0;
  for (const part of plain.split(THIN_SPACE)) {
    ctx.fillText(part, at, y);
    for (const accent of accents) {
      if (accent.at < done || accent.at >= done + part.length) continue;
      const ink = ctx.measureText(accent.capital);
      const from = Math.round(-ink.actualBoundingBoxLeft / unit);
      const to = Math.round(ink.actualBoundingBoxRight / unit);
      const left = at + ctx.measureText(part.slice(0, accent.at - done)).width + (from + Math.floor((to - from - accent.rows[0]!.length + 1) / 2)) * unit;
      // A capital is seven of the font's pixels tall, and the accent leaves one of them clear above it.
      const top = y - (8 + accent.rows.length) * unit;
      accent.rows.forEach((row, r) => [...row].forEach((c, i) => c === '#' && ctx.fillRect(Math.round(left + i * unit), Math.round(top + r * unit), Math.ceil(unit), Math.ceil(unit))));
    }
    at += ctx.measureText(part).width + 4 * unit;
    done += part.length + 1;
  }
  ctx.textAlign = align;
}

/** The game's name and its address along the bottom edge of every card. */
function footer(ctx: CanvasRenderingContext2D): void {
  pixel(ctx, 18);
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  letters(ctx, STR.name.toUpperCase(), 60, 1040);
  ctx.textAlign = 'right';
  ctx.fillStyle = FADED;
  ctx.fillText(SHOWN_ADDRESS, SIDE - 60, 1040);
  ctx.textAlign = 'left';
}

/** A postage stamp with teeth all round, and whatever `inside` paints on it. */
function stamp(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, inside: () => void): void {
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = PAPER;
  const tooth = 8;
  for (let i = tooth; i < w; i += tooth * 2) {
    ctx.beginPath();
    ctx.arc(x + i, y, tooth / 2, 0, Math.PI * 2);
    ctx.arc(x + i, y + h, tooth / 2, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = tooth; i < h; i += tooth * 2) {
    ctx.beginPath();
    ctx.arc(x, y + i, tooth / 2, 0, Math.PI * 2);
    ctx.arc(x + w, y + i, tooth / 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffe3a0';
  ctx.fillRect(x + 12, y + 12, w - 24, h - 24);
  ctx.strokeStyle = '#e0a53a';
  ctx.lineWidth = 3;
  ctx.strokeRect(x + 12, y + 12, w - 24, h - 24);
  inside();
}

/** Somebody's head in an outfit, off the small sheet of everybody. */
async function face(id: Id, outfit: OutfitId): Promise<HTMLCanvasElement> {
  const [all, s] = await Promise.all([load('assets/people/everybody.png'), fetch(`${import.meta.env.BASE_URL}assets/people/people.json`).then((a) => a.json() as Promise<Sheets>)]);
  const one = document.createElement('canvas');
  one.width = s.w;
  one.height = s.h;
  const ctx = one.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(all, 0, -s.everybody.order.indexOf(id) * s.h);
  const data = ctx.getImageData(0, 0, s.w, s.h);
  dye(data.data, paletteOf(outfitOf(outfit), s.regions));
  ctx.putImageData(data, 0, 0);
  const out = document.createElement('canvas');
  out.width = HEAD.w;
  out.height = HEAD.h;
  out.getContext('2d')!.drawImage(one, -HEAD.left, -crown(one));
  return out;
}

/** The postcard of a run: a picture of how far it went, who signed it, the score and who was beside him. */
export async function paintPostcard(run: RunEnd): Promise<HTMLCanvasElement> {
  const outfit = run.outfit ?? 'hibisco';
  const [photo, badges, cup, me, mate] = await Promise.all([load(`assets/share/photo-${run.reached}.png`), load('assets/sprites/badges.png'), load('assets/story/cup.png'), face('adorninho', outfit), face(run.mate, outfit), fonts()]);
  const { canvas, ctx } = sheet();
  const left = 60;
  const top = 60;
  ctx.fillStyle = INK;
  ctx.fillRect(left - 4, top - 4, photo.width * PX + 8, photo.height * PX + 8);
  ctx.drawImage(photo, left, top, photo.width * PX, photo.height * PX);

  script(ctx, 80);
  ctx.fillStyle = RED;
  ctx.fillText(STR.postcard[run.reached]!, left, 862);

  pixel(ctx, 22);
  ctx.fillStyle = INK;
  letters(ctx, STR.share.reached[run.reached]!.toUpperCase(), left, 906);
  pixel(ctx, 44);
  letters(ctx, `${run.name} ${points(run.score)}`, left, 966);

  // The five classes: those he won in their colours, and the cup at the end of them.
  for (let i = 0; i < LAST; i++) {
    ctx.globalAlpha = i < run.reached ? 1 : 0.22;
    ctx.drawImage(badges, i * 24, 0, 24, 12, left - 8 + i * 66, 980, 60, 30);
  }
  ctx.globalAlpha = 1;
  if (run.reached >= LAST) ctx.drawImage(cup, left + 336, 972, cup.width, cup.height);

  stamp(ctx, 796, 790, 224, 200, () => {
    const k = 4;
    ctx.drawImage(me, 796 + 16, 818, HEAD.w * k, HEAD.h * k);
    ctx.drawImage(mate, 796 + 112, 818, HEAD.w * k, HEAD.h * k);
    ctx.fillStyle = INK;
    ctx.fillRect(808, 910, 200, 4);
    ctx.textAlign = 'center';
    ['ADORNINHO', `+ ${personOf(run.mate).name}`].forEach((words, i) => {
      pixel(ctx, 16);
      letters(ctx, words, 796 + 112, 940 + i * 26);
    });
    ctx.textAlign = 'left';
  });

  footer(ctx);
  return canvas;
}

/** Breaks a line at spaces so that none is wider than `width`. */
function wrap(ctx: CanvasRenderingContext2D, text: string, width: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    const longer = line ? `${line} ${word}` : word;
    if (line && lettersWidth(ctx, longer) > width) {
      lines.push(line);
      line = word;
    } else {
      line = longer;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export interface StickerCard {
  /** Where the sticker is on the sheet of stickers, counted from 0. */
  index: number;
  name: string;
  how: string;
  count: number;
  total: number;
}

/** One sticker, large, on a page of the album. */
export async function paintStickerCard(card: StickerCard): Promise<HTMLCanvasElement> {
  const [stickers] = await Promise.all([load('assets/sprites/stickers.png'), fonts()]);
  const { canvas, ctx } = sheet();

  // The page of an album: a grid of faint dots.
  ctx.fillStyle = '#e6dcc6';
  for (let y = 60; y < SIDE - 40; y += 40) for (let x = 60; x < SIDE - 40; x += 40) ctx.fillRect(x, y, 4, 4);

  script(ctx, 60);
  ctx.fillStyle = RED;
  ctx.textAlign = 'center';
  ctx.fillText(STR.album.cover, SIDE / 2, 122);

  const s = 16;
  const side = STICKER_SIDE * s;
  const sx = (card.index % STICKER_COLUMNS) * STICKER_SIDE;
  const sy = Math.floor(card.index / STICKER_COLUMNS) * STICKER_SIDE;
  ctx.save();
  ctx.translate(SIDE / 2, 168 + side / 2);
  ctx.rotate(-0.04);
  ctx.fillStyle = 'rgba(42, 35, 64, 0.18)';
  ctx.fillRect(-side / 2 + 10, -side / 2 + 14, side, side);
  ctx.drawImage(stickers, sx, sy, STICKER_SIDE, STICKER_SIDE, -side / 2, -side / 2, side, side);
  ctx.restore();

  script(ctx, 72);
  ctx.fillStyle = INK;
  ctx.fillText(card.name, SIDE / 2, 872);
  pixel(ctx, 20);
  ctx.fillStyle = FADED;
  wrap(ctx, card.how.toUpperCase(), SIDE - 160).forEach((line, i) => letters(ctx, line, SIDE / 2, 920 + i * 32));
  pixel(ctx, 20);
  ctx.fillStyle = RED;
  ctx.fillText(`${card.count}/${card.total}`, SIDE / 2, 996);
  ctx.textAlign = 'left';

  footer(ctx);
  return canvas;
}

/** The whole album on one card: the stickers earned in their places, and a numbered place for each of the rest. */
export async function paintAlbumCard(earned: readonly boolean[]): Promise<HTMLCanvasElement> {
  const [stickers] = await Promise.all([load('assets/sprites/stickers.png'), fonts()]);
  const { canvas, ctx } = sheet();
  script(ctx, 72);
  ctx.fillStyle = RED;
  ctx.textAlign = 'center';
  ctx.fillText(STR.album.cover, SIDE / 2, 124);

  const s = 5;
  const side = STICKER_SIDE * s;
  const gap = 10;
  const left = (SIDE - STICKER_COLUMNS * side - (STICKER_COLUMNS - 1) * gap) / 2;
  earned.forEach((has, i) => {
    const x = left + (i % STICKER_COLUMNS) * (side + gap);
    const y = 166 + Math.floor(i / STICKER_COLUMNS) * (side + gap);
    if (has) {
      ctx.drawImage(stickers, (i % STICKER_COLUMNS) * STICKER_SIDE, Math.floor(i / STICKER_COLUMNS) * STICKER_SIDE, STICKER_SIDE, STICKER_SIDE, x, y, side, side);
      return;
    }
    ctx.strokeStyle = '#cfc4a8';
    ctx.lineWidth = 4;
    ctx.setLineDash([14, 10]);
    ctx.strokeRect(x + 8, y + 8, side - 16, side - 16);
    ctx.setLineDash([]);
    pixel(ctx, 30);
    ctx.fillStyle = '#cfc4a8';
    ctx.fillText(String(i + 1), x + side / 2, y + side / 2 + 14);
  });

  pixel(ctx, 30);
  ctx.fillStyle = INK;
  ctx.fillText(`${earned.filter(Boolean).length}/${earned.length}`, SIDE / 2, 1000);
  ctx.textAlign = 'left';
  footer(ctx);
  return canvas;
}

/** The key art, for sharing the game itself. */
export async function paintKeyArt(): Promise<HTMLCanvasElement> {
  const art = await load(`assets/share/key-art-${LANG}.png`);
  const canvas = document.createElement('canvas');
  canvas.width = art.width;
  canvas.height = art.height;
  canvas.getContext('2d')!.drawImage(art, 0, 0);
  return canvas;
}
