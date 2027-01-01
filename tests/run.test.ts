import { describe, expect, it } from 'vitest';
import { addScore, cleanBoard } from '../src/game/leaderboard';
import { PEOPLE, personOf } from '../src/game/people';
import { LAST, gamesOf, isChampion, isFree, isIn, levelOf, newRun, played, reachedBy, readRun } from '../src/game/run';
import { dareUrl, parseDare, points, road, runText } from '../src/game/share';
import { STICKERS, addStickers, cleanAlbum, earnedBy, earnedIn } from '../src/game/stickers';
import { Tally } from '../src/game/tally';

describe('a run up the classes', () => {
  const run = newRun('hibisco', 'menina', 7);
  it('deals five pairs of ten different people, and not his partner', () => {
    const all = run.pairs.flat();
    expect(new Set(all).size).toBe(LAST * 2);
    expect(all).not.toContain('menina');
    expect(new Set([...run.wear, run.outfit]).size).toBe(6);
    expect(newRun('hibisco', 'menina', 7)).toEqual(run);
  });
  it('has those who hit hard and reach far further up', () => {
    const worth = (level: number): number => {
      let n = 0;
      for (let seed = 1; seed <= 40; seed++) for (const p of newRun('mar', 'nina', seed).pairs[level]!) n += personOf(p).stats.smash + personOf(p).stats.reach;
      return n;
    };
    expect(worth(4)).toBeGreaterThan(worth(0));
  });
  it('goes up with a match won and ends with one lost', () => {
    const up = played(run, [2, 1], 3000);
    expect([levelOf(up), reachedBy(up), isIn(up), up.points]).toEqual([1, 1, true, 3000]);
    const out = played(up, [0, 2], 400);
    expect([levelOf(out), reachedBy(out), isIn(out), isChampion(out), out.points]).toEqual([1, 1, false, false, 3400]);
  });
  it('is the cup after the five of them, the last of five games', () => {
    let r = run;
    for (let i = 0; i < LAST; i++) r = played(r, [2, 0], 100);
    expect([isChampion(r), isIn(r), levelOf(r)]).toEqual([true, false, 4]);
    expect([0, 1, 2, 3, 4].map(gamesOf)).toEqual([3, 3, 3, 3, 5]);
  });
  it('lets anybody take the other place but those who still wait', () => {
    const up = played(run, [2, 0], 0);
    expect(isFree(up, run.pairs[0]![0])).toBe(true);
    expect(isFree(up, run.pairs[1]![0])).toBe(false);
    expect(PEOPLE.filter((p) => isFree(run, p))).toHaveLength(31 - 10);
  });
  it('is read back as it was kept, and not if somebody has been at it', () => {
    expect(readRun(JSON.parse(JSON.stringify(run)))).toEqual(run);
    for (const bad of [null, {}, { ...run, mate: 'zico' }, { ...run, points: -1 }, { ...run, pairs: run.pairs.slice(1) }, { ...run, results: [[0, 2]] }, { ...run, outfit: 'x' }]) expect(readRun(bad)).toBeUndefined();
  });
});

describe('the board and what is shared', () => {
  const e = { name: 'RUY', score: 5200, date: '2027-01-01', mate: 'menina', reached: 2 } as const;
  it('puts a tie under the older one and throws out bad rows', () => {
    expect(addScore([e, { ...e, score: 100 }], e).rank).toBe(2);
    expect(cleanBoard([e, { ...e, name: 'ruy' }, { ...e, reached: 9 }, { ...e, mate: 'zico' }, 4])).toEqual([e]);
  });
  it('carries a dare there and back', () => {
    expect(parseDare(new URL(dareUrl('https://ruyadorno.com/x/', e)).search)).toEqual({ name: 'RUY', score: 5200 });
    for (const bad of ['', '?beat=12', '?beat=-4&by=RUY', '?beat=5200&by=<b>', '?beat=9999999&by=RUY']) expect(parseDare(bad)).toBeUndefined();
  });
  it('says how far it went', () => {
    expect([points(5200), points(1234567)]).toEqual(['5,200', '1,234,567']);
    expect(road(2)).toBe('🎾✅✅❌⬜⬜');
    expect(road(5)).toBe('🎾✅✅✅✅✅🏆');
    expect(runText(e, 'https://ruyadorno.com/x/')).toContain('Made it to class B. 5,200 points with Bia.');
  });
});

describe('the album', () => {
  it('has twenty stickers, three of them secret', () => {
    expect(STICKERS).toHaveLength(20);
    expect(STICKERS.filter((s) => 'secret' in s)).toHaveLength(3);
  });
  it('gives nothing for nothing, and what was done for what was done', () => {
    const t = new Tally();
    expect(earnedIn(t)).toEqual([]);
    Object.assign(t, { aces: 1, by: { smash: 1, gancho: 2 }, longest: 20 });
    expect(earnedIn(t)).toEqual(['ace', 'hook', 'smash', 'rally']);
  });
  it('gives the classes on the way up, the cup at the end, and friends', () => {
    let r = newRun('mar', 'nina', 3);
    expect(earnedBy(r, 0)).toEqual([]);
    r = played(r, [2, 0], 0);
    expect(earnedBy(r, 1)).toEqual(['C']);
    for (let i = 0; i < 4; i++) r = played(r, [2, 0], 0);
    expect(earnedBy(r, 5)).toEqual(['C', 'B', 'A', 'PRO', 'cup', 'friends']);
  });
  it('keeps the first day of each, and only what it knows', () => {
    const { album, fresh } = addStickers({ ace: 'a' }, ['ace', 'lob', 'lob'], 'b');
    expect([album, fresh]).toEqual([{ ace: 'a', lob: 'b' }, ['lob']]);
    expect(cleanAlbum({ ace: 'a', x: 'y', lob: 3 })).toEqual({ ace: 'a' });
  });
});
