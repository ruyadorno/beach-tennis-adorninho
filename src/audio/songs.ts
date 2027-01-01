import { type NoteEvent, type Song, type Voice, noteToFreq, parseMelody } from './notes';

/** The same bar of a drum, over and over: "x" is a stroke, "X" an accent, "." nothing. */
function beat(voice: Voice, bars: number, pattern: string, freq?: string): NoteEvent[] {
  const out: NoteEvent[] = [];
  const p = pattern.replace(/\s/g, '');
  for (let step = 0; step < bars * 16; step++) {
    const c = p[step % p.length];
    if (c !== '.') out.push({ step, voice, len: 1, vel: c === 'X' ? 1 : 0.6, ...(freq ? { freq: noteToFreq(freq) } : {}) });
  }
  return out;
}

function chords(names: ReadonlyArray<readonly string[]>, rhythm: string): NoteEvent[] {
  const out: NoteEvent[] = [];
  names.forEach((notes, bar) => {
    [...rhythm].forEach((c, i) => {
      if (c === 'x') for (const n of notes) out.push({ step: bar * 16 + i, voice: 'chord', freq: noteToFreq(n), len: 2, vel: 0.6 });
    });
  });
  return out;
}

/** A tune over a bass, with a chord to each bar. */
function tune(lead: string, bass: string): NoteEvent[] {
  return [...parseMelody(lead, 'lead').events, ...parseMelody(bass, 'bass').events];
}
const bell = (bars: number, at: readonly number[], high: string, low: string, vel = 0.35): NoteEvent[] =>
  Array.from({ length: bars }).flatMap((_, bar) => at.map((s, i): NoteEvent => ({ step: bar * 16 + s, voice: 'agogo', freq: noteToFreq((i + bar) % 2 ? low : high), len: 1, vel })));

const [CM, DM, EM, FM, G7, AM] = [['E4', 'G4', 'B4'], ['F4', 'A4', 'C5'], ['G4', 'B4', 'D5'], ['F4', 'A4', 'E5'], ['F4', 'B4', 'D5'], ['E4', 'A4', 'C5']] as const;

/** Around the matches: a bossa in C, unhurried, with two notes that answer each other like rackets. */
export const TITLE: Song = {
  name: 'toc-toc',
  bpm: 96,
  steps: 8 * 16,
  events: [
    ...tune(
      `
  G5 . E5 . . . G5 . E5 . . D5 - - . . | A5 . F5 . . . A5 . F5 . . E5 - - . . |
  G5 . E5 . . . C6 - B5 - A5 - G5 - - . | F5 - - E5 - - D5 - - - B4 - D5 - . . |
  C5 - E5 - A5 - - G5 - - E5 - - . . . | C5 - F5 - A5 - - G5 - - F5 - - . . . |
  E5 - G5 - B5 - - A5 - G5 - E5 - . . . | F5 - D5 - B4 - G4 - C5 - - - - - . .`,
      `
  C3 - - . . G2 - - C3 - - . . G2 - . | D3 - - . . A2 - - D3 - - . . A2 - . |
  C3 - - . . G2 - - A2 - - . . E2 - . | D3 - - . . A2 - - G2 - - . . B2 - . |
  A2 - - . . E2 - - A2 - - . . E2 - . | F2 - - . . C3 - - F2 - - . . C3 - . |
  E2 - - . . B2 - - A2 - - . . E2 - . | D3 - - . . G2 - - C3 - - . . G2 - .`,
    ),
    ...chords([CM, DM, CM, G7, AM, FM, EM, G7], 'x..x..x...x..x..'),
    ...beat('tom', 8, 'x.......X.......', 'A1'),
    ...beat('tamborim', 8, 'x..x..x...x..x..'),
    ...beat('ganza', 8, 'Xxxx'),
  ],
};

/** On the beach: a baião in G, with its triangle, light enough to hear the ball over it. */
export const BAIAO: Song = {
  name: 'baiao-da-rede',
  bpm: 108,
  steps: 8 * 16,
  events: [
    ...tune(
      `
  D5 - . D5 E5 - D5 - B4 - . G4 - - . . | D5 - . D5 F5 - E5 - D5 - . B4 - - . . |
  C5 - . C5 E5 - D5 - C5 - . A4 - - . . | B4 - . D5 G4 - - - - - . . . . . . |
  G5 - . G5 F5 - E5 - D5 - . B4 - - . . | C5 - . E5 D5 - C5 - B4 - . G4 - - . . |
  A4 - . C5 B4 - A4 - G4 - . F4 - - . . | G4 - . B4 G4 - - - - - . . . . . .`,
      `
  G2 - - G2 - - D3 . G2 - - G2 - - D3 . | G2 - - G2 - - D3 . G2 - - F2 - - F2 . |
  C3 - - C3 - - G2 . A2 - - A2 - - E2 . | G2 - - G2 - - D3 . G2 - - D2 - - D2 . |
  G2 - - G2 - - D3 . G2 - - G2 - - D3 . | C3 - - C3 - - G2 . G2 - - G2 - - D3 . |
  F2 - - F2 - - C3 . F2 - - F2 - - D2 . | G2 - - G2 - - D3 . G2 - - G2 - - . .`,
    ),
    ...beat('tom', 8, 'X..x....X..x....', 'G1'),
    ...beat('triangle', 8, 'xxXx'),
    ...beat('snare', 8, '......x.......x.').map((e) => ({ ...e, vel: 0.25 })),
  ],
};

/** In the arena and in the final: drums that came with the stand, a riff in A minor, and bells. */
export const ARENA: Song = {
  name: 'noite-na-arena',
  bpm: 112,
  steps: 8 * 16,
  events: [
    ...tune(
      `
  A4 . A4 C5 . A4 . E5 - . D5 . C5 . . . | A4 . A4 C5 . A4 . G4 - . . . . . . . |
  A4 . A4 C5 . A4 . E5 - . G5 . E5 . . . | F5 - E5 . D5 - C5 . B4 - . . E4 . . . |
  A5 - . G5 . E5 . . D5 - . E5 . . . . | C5 - . D5 . E5 . . D5 - . B4 . . . . |
  F5 - . E5 . C5 . . A4 - . C5 . . . . | B4 . B4 D5 . B4 . E5 - - - - . . . .`,
      `
  A2 . . A2 . . G2 . A2 . . A2 . C3 . . | A2 . . A2 . . G2 . A2 . . G2 . E2 . . |
  A2 . . A2 . . G2 . A2 . . A2 . C3 . . | F2 . . F2 . . F2 . E2 . . E2 . G2 . . |
  A2 . . A2 . . A2 . G2 . . G2 . G2 . . | F2 . . F2 . . F2 . G2 . . G2 . G2 . . |
  F2 . . F2 . . F2 . D2 . . D2 . F2 . . | E2 . . E2 . . E2 . E2 . . G2 . B2 . .`,
    ),
    ...beat('kick', 8, 'X..x..X...X.x...'),
    ...beat('snare', 8, '....x..x....x.xx').map((e) => ({ ...e, vel: (e.vel ?? 1) * 0.5 })),
    ...beat('tom', 8, 'x.......X...x...', 'A1'),
    ...beat('ganza', 8, 'XxxXxxXx'),
    ...bell(8, [0, 3, 6, 10, 12], 'A5', 'E5', 0.3),
  ],
};

/** The opening story: a slow morning in F. */
export const STORY: Song = {
  name: 'domingo',
  bpm: 84,
  steps: 8 * 16,
  events: [
    ...tune(
      `
  C5 - - - A4 - - - F4 - - - G4 - A4 - | Bb4 - - - G4 - - - - - - - . . . . |
  C5 - - - D5 - - - C5 - - - A4 - G4 - | F4 - - - G4 - - - - - - - . . . . |
  A4 - - - C5 - - - F5 - - - E5 - D5 - | C5 - - - D5 - - - Bb4 - - - . . . . |
  A4 - - - Bb4 - - - C5 - - - G4 - - - | F4 - - - - - - - - - - - . . . .`,
      `
  F2 - - - C3 - - - F2 - - - C3 - - - | G2 - - - D3 - - - C3 - - - G2 - - - |
  A2 - - - E3 - - - D3 - - - A2 - - - | Bb2 - - - F2 - - - C3 - - - G2 - - - |
  F2 - - - C3 - - - D3 - - - A2 - - - | Bb2 - - - F3 - - - G2 - - - D3 - - - |
  C3 - - - G2 - - - C3 - - - E2 - - - | F2 - - - C3 - - - F2 - - - . . . .`,
    ),
    ...chords([['A4', 'C5', 'E5'], ['Bb4', 'D5', 'F5'], ['A4', 'C5', 'E5'], ['Bb4', 'D5', 'F5'], ['A4', 'C5', 'F5'], ['Bb4', 'D5', 'F5'], ['G4', 'Bb4', 'E5'], ['A4', 'C5', 'F5']], '....x.......x...'),
    ...beat('triangle', 8, 'x...x...x...x.x.').map((e) => ({ ...e, vel: 0.35 })),
    ...beat('ganza', 8, 'x.x.').map((e) => ({ ...e, vel: 0.3 })),
  ],
};

/** The cup is theirs: a frevo in D, at a run. */
export const CHAMPION: Song = {
  name: 'frevo-da-taca',
  bpm: 138,
  steps: 8 * 16,
  events: [
    ...tune(
      `
  D5 . F#5 . A5 . D6 - . A5 . F#5 A5 - - . | B5 . G5 . B5 . D6 - . B5 . G5 B5 - - . |
  A5 . F#5 . D5 . F#5 - . A5 . F#5 D5 - - . | E5 . G5 . F#5 . E5 - . C#5 . E5 A4 - - . |
  D5 . F#5 . A5 . D6 - . A5 . F#5 A5 - - . | B5 . D6 . B5 . G5 - . B5 . A5 G5 - - . |
  F#5 . A5 . F#5 . D5 - . E5 . G5 E5 - - . | D5 . D5 . C#5 . E5 . D5 - - - - - . .`,
      `
  D3 . A2 . D3 . A2 . D3 . A2 . D3 . A2 . | G2 . D3 . G2 . D3 . G2 . D3 . G2 . D3 . |
  D3 . A2 . D3 . A2 . D3 . A2 . D3 . A2 . | A2 . E3 . A2 . E3 . A2 . E3 . A2 . C#3 . |
  D3 . A2 . D3 . A2 . D3 . A2 . D3 . A2 . | G2 . D3 . G2 . D3 . G2 . D3 . G2 . D3 . |
  D3 . A2 . D3 . A2 . A2 . E3 . A2 . E3 . | D3 . A2 . A2 . C#3 . D3 . A2 . D3 . . .`,
    ),
    ...beat('kick', 8, 'X...x...X...x...'),
    ...beat('snare', 8, 'x.xXx.xXx.xXxxXx').map((e) => ({ ...e, vel: (e.vel ?? 1) * 0.45 })),
    ...beat('hat', 8, '..x.'),
    { step: 0, voice: 'crash', len: 4, vel: 0.5 },
    ...bell(8, [0, 6, 8, 14], 'D6', 'A5', 0.25),
  ],
};

/** Out of the ladder: the beach empties, in A minor. */
export const DEFEAT: Song = {
  name: 'fim-de-tarde',
  bpm: 76,
  steps: 8 * 16,
  events: [
    ...tune(
      `
  E5 - - - C5 - - - A4 - - - - - . . | F5 - - - E5 - D5 - C5 - - - - - . . |
  D5 - - - B4 - - - G4 - - - B4 - - - | C5 - - - - - - - . . . . . . . . |
  A4 - - - C5 - - - E5 - - - D5 - C5 - | F5 - - - D5 - - - A4 - - - - - . . |
  B4 - - - D5 - - - G#4 - - - B4 - - - | A4 - - - - - - - . . . . . . . .`,
      `
  A2 - - - - - E3 - A2 - - - - - . . | F2 - - - - - C3 - F2 - - - - - . . |
  G2 - - - - - D3 - G2 - - - - - . . | C3 - - - - - G2 - C3 - - - - - . . |
  A2 - - - - - E3 - A2 - - - - - . . | D3 - - - - - A2 - D3 - - - - - . . |
  E2 - - - - - B2 - E2 - - - - - . . | A2 - - - - - E2 - A2 - - - - - . .`,
    ),
    ...chords([AM, FM, ['G4', 'B4', 'D5'], CM, AM, DM, ['E4', 'G#4', 'B4'], AM], 'x.......x.......'),
    ...beat('ganza', 8, 'x...x...x...x.x.').map((e) => ({ ...e, vel: 0.25 })),
  ],
};
