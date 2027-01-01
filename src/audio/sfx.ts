import { Kept } from '../game/kept';
import { SOUND } from '../tuning';
import { audio, letGo } from './engine';
import { noteToFreq } from './notes';

/** Sound effects, all synthesized on the spot: square and triangle waves and a little noise. */
interface Tone {
  type?: OscillatorType;
  /** Hz at the start and, if it slides, at the end. */
  from: number;
  to?: number;
  /** Seconds after the effect starts. */
  at?: number;
  dur: number;
  gain?: number;
}

interface Hiss {
  at?: number;
  dur: number;
  gain?: number;
  /** Filter frequency at the start and end. */
  from: number;
  to?: number;
  kind?: BiquadFilterType;
}

function tone(t: Tone): void {
  const ctx = audio.ctx!;
  const start = ctx.currentTime + (t.at ?? 0);
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = t.type ?? 'square';
  osc.frequency.setValueAtTime(t.from, start);
  if (t.to !== undefined) osc.frequency.exponentialRampToValueAtTime(Math.max(1, t.to), start + t.dur);
  const peak = t.gain ?? 0.3;
  g.gain.setValueAtTime(0.0001, start);
  g.gain.linearRampToValueAtTime(peak, start + 0.005);
  g.gain.setValueAtTime(peak, start + t.dur * 0.6);
  g.gain.exponentialRampToValueAtTime(0.0001, start + t.dur);
  osc.connect(g).connect(audio.sfxBus!);
  osc.start(start);
  osc.stop(start + t.dur + 0.02);
  letGo(osc, g);
}

function hiss(h: Hiss): void {
  const ctx = audio.ctx!;
  const start = ctx.currentTime + (h.at ?? 0);
  const src = ctx.createBufferSource();
  src.buffer = audio.noiseBuffer();
  const f = ctx.createBiquadFilter();
  f.type = h.kind ?? 'bandpass';
  f.frequency.setValueAtTime(h.from, start);
  if (h.to !== undefined) f.frequency.exponentialRampToValueAtTime(h.to, start + h.dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(h.gain ?? 0.3, start);
  g.gain.exponentialRampToValueAtTime(0.0001, start + h.dur);
  src.connect(f).connect(g).connect(audio.sfxBus!);
  src.start(start, Math.random() * 0.5, h.dur + 0.02);
  letGo(src, f, g);
}

/** A run of notes, one after another. */
function tune(notes: string[], each: number, opts: Partial<Tone> = {}): void {
  notes.forEach((n, i) => tone({ from: noteToFreq(n), at: i * each, dur: each * 1.6, gain: 0.22, ...opts }));
}

const EFFECTS = {
  // The ball on the racket: a hollow knock, higher and louder the harder it is.
  soft: () => {
    tone({ type: 'triangle', from: 420, to: 300, dur: 0.06, gain: 0.24 });
    hiss({ from: 1800, to: 900, dur: 0.04, gain: 0.1 });
  },
  volley: () => {
    tone({ type: 'triangle', from: 560, to: 330, dur: 0.07, gain: 0.42 });
    hiss({ from: 2600, to: 1000, dur: 0.05, gain: 0.2 });
  },
  smash: () => {
    tone({ type: 'triangle', from: 760, to: 240, dur: 0.11, gain: 0.6 });
    tone({ type: 'sine', from: 190, to: 60, dur: 0.14, gain: 0.5 });
    hiss({ from: 4200, to: 900, dur: 0.12, gain: 0.34 });
  },
  toss: () => tone({ type: 'sine', from: 300, to: 620, dur: 0.16, gain: 0.08 }),
  land: () => hiss({ from: 700, to: 180, dur: 0.11, gain: 0.34, kind: 'lowpass' }),
  net: () => {
    hiss({ from: 1600, to: 400, dur: 0.18, gain: 0.3 });
    tone({ type: 'sine', from: 140, to: 80, dur: 0.12, gain: 0.3 });
  },
  cord: () => tone({ type: 'triangle', from: 1200, to: 900, dur: 0.14, gain: 0.2 }),
  dive: () => hiss({ from: 2400, to: 400, dur: 0.3, gain: 0.28 }),
  best: () => tone({ type: 'sine', from: 1760, dur: 0.07, gain: 0.07 }),
  whistle: () => whistle([0.2]),
  // The stand: a roar that swells and goes, and a groan.
  roar: () => {
    hiss({ from: 700, to: 1300, dur: 1.9, gain: 0.55 });
    hiss({ at: 0.05, from: 1400, to: 2200, dur: 1.5, gain: 0.3 });
    tune(['C5', 'E5', 'G5', 'C6', 'G5', 'C6'], 0.1, { gain: 0.16 });
  },
  groan: () => {
    hiss({ from: 520, to: 200, dur: 1.1, gain: 0.4 });
    tune(['G4', 'Eb4', 'C4'], 0.18, { type: 'triangle', gain: 0.2 });
  },
  ooh: () => hiss({ from: 480, to: 760, dur: 0.6, gain: 0.35 }),
  won: () => tune(['C5', 'C5', 'C5', 'E5', 'G5', 'F5', 'G5', 'C6'], 0.12),
  over: () => tune(['B4', 'G4', 'E4', 'B3'], 0.22, { type: 'triangle', gain: 0.3 }),
  // The rackets of a pair, and a smash sent back.
  tap: () => {
    tone({ type: 'triangle', from: 880, to: 620, dur: 0.05, gain: 0.3 });
    tone({ type: 'triangle', from: 940, to: 660, at: 0.03, dur: 0.06, gain: 0.3 });
  },
  block: () => tone({ type: 'sine', from: 260, to: 90, dur: 0.1, gain: 0.5 }),
  sticker: () => tune(['A5', 'C#6', 'E6', 'A6'], 0.06, { type: 'triangle', gain: 0.28 }),
  // The story: a letter as it is written, and somebody amazed.
  say: () => tone({ from: 940, dur: 0.035, gain: 0.06 }),
  wow: () => tune(['G4', 'C5', 'E5'], 0.07, { type: 'triangle', gain: 0.2 }),
  firework: () => {
    tone({ type: 'sine', from: 300, to: 1250, dur: 0.35, gain: 0.08 });
    hiss({ at: 0.36, from: 2600, to: 400, dur: 0.5, gain: 0.3 });
  },
  blip: () => tone({ from: 660, dur: 0.05, gain: 0.14 }),
  confirm: () => tune(['B5', 'E6'], 0.06, { gain: 0.18 }),
} as const;

function whistle(blows: readonly number[]): void {
  let at = 0;
  for (const dur of blows) {
    tone({ from: 2350, dur, at, gain: 0.09 });
    tone({ from: 2290, dur, at, gain: 0.09 });
    at += dur + 0.07;
  }
}

export type SfxName = keyof typeof EFFECTS;

// The sound of the very first press is asked for before the browser has let the sound start, so
// it waits a moment for it.
const waiting = new Kept<SfxName>(SOUND.keep);
audio.onStart(() => {
  const name = waiting.take(performance.now());
  if (name) EFFECTS[name]();
});

/** Plays an effect. Silent until the first tap has unlocked audio, but for the tap's own. */
export function sfx(name: SfxName): void {
  if (!audio.ready) {
    waiting.keep(name, performance.now());
    return;
  }
  EFFECTS[name]();
}
