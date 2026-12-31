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

const LEAD = `
  . . E5 - G5 - A5 G5 - E5 - D5 - E5 - . | . . D5 - F5 - A5 - G5 - - F5 D5 - . . |
  . . E5 - G5 - A5 C6 - A5 - G5 - E5 - . | D5 - - E5 - - F5 - E5 - D5 - C5 - - . |
  . . A5 - C6 - B5 A5 - G5 - E5 - G5 - . | . . A5 - A5 - G5 - F5 - - A5 G5 - . . |
  . . E5 - G5 - A5 C6 - A5 - G5 - E5 - . | D5 - F5 - B4 - D5 - C5 - - - - - . .`;
const BASS = `
  C3 - - . G2 - C3 - - . . . G2 - . . | D3 - - . A2 - D3 - - . . . G2 - . . |
  C3 - - . G2 - A2 - - . . . E2 - . . | D3 - - . A2 - G2 - - . . . B2 - . . |
  A2 - - . E2 - A2 - - . . . E2 - . . | F2 - - . C3 - F2 - - . . . G2 - . . |
  C3 - - . G2 - A2 - - . . . E2 - . . | D3 - - . G2 - C3 - - . . . G2 - . .`;
const BARS = 8;

/** A samba for the title: surdo, tamborim and ganzá under a tune in C. */
export const SAMBA: Song = {
  name: 'samba',
  bpm: 104,
  steps: BARS * 16,
  events: [
    ...parseMelody(LEAD, 'lead').events,
    ...parseMelody(BASS, 'bass').events,
    ...chords([['E4', 'G4', 'B4'], ['F4', 'A4', 'C5'], ['E4', 'G4', 'B4'], ['F4', 'A4', 'B4'], ['E4', 'G4', 'C5'], ['F4', 'A4', 'C5'], ['E4', 'G4', 'B4'], ['F4', 'B4', 'D5']], 'x..x..x...x..x..'),
    ...beat('tom', BARS, '....x... ....X...', 'A1'),
    ...beat('tamborim', BARS, 'x.x..x.x.x..x.x.'),
    ...beat('ganza', BARS, 'XxxXXxxXXxxXXxxX'),
  ],
};

/** The drums alone, for under a match: the stand has brought its own. */
export const BATUCADA: Song = {
  name: 'batucada',
  bpm: 100,
  steps: 4 * 16,
  events: [
    ...beat('tom', 4, '....x... ....X...', 'A1'),
    ...beat('tamborim', 4, 'x.x..x.x.x..x.x.'),
    ...beat('ganza', 4, 'XxxXXxxXXxxXXxxX'),
    ...[0, 1, 2, 3].flatMap((bar) => [0, 3, 6, 10, 12].map((s, i): NoteEvent => ({ step: bar * 16 + s, voice: 'agogo', freq: noteToFreq((i + bar) % 2 ? 'E5' : 'A5'), len: 1, vel: 0.35 }))),
  ],
};
