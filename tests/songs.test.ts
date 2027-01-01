import { describe, expect, it } from 'vitest';
import * as songs from '../src/audio/songs';

describe('the songs', () => {
  for (const s of Object.values(songs)) {
    it(`${s.name} has whole bars and every note inside them`, () => {
      expect(s.steps % 16).toBe(0);
      const lead = s.events.filter((e) => e.voice === 'lead');
      const bass = s.events.filter((e) => e.voice === 'bass');
      for (const line of [lead, bass]) expect(Math.max(...line.map((e) => e.step + e.len))).toBeGreaterThan(s.steps - 16);
      for (const e of s.events) expect(e.step + (e.voice === 'lead' || e.voice === 'bass' ? e.len : 0), e.voice).toBeLessThanOrEqual(s.steps);
    });
  }
});
