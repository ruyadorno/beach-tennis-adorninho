import { audio, whiteNoise } from './engine';
import type { Song } from './notes';
import { Voices } from './voices';

/**
 * Plays a Song round and round. It is written on the voices of `voices.ts` once, into a buffer with no
 * speaker, and that is what plays: making each note as it was due took some seventy pieces of sound a
 * second for as long as a match lasts, and an iPhone gave up before the end of one.
 */

/** Songs kept once written, a few megabytes each: the one that plays and the one before it. */
const KEPT = 2;

/** One round of a song, with the end of the round before still ringing over its start. */
export async function write(song: Song, rate: number): Promise<AudioBuffer> {
  const stepDur = 60 / song.bpm / 4;
  const round = Math.round(song.steps * stepDur * rate);
  const ctx = new OfflineAudioContext(1, round * 2, rate);
  const voices = new Voices(ctx, ctx.destination, whiteNoise(ctx));
  for (const again of [0, 1]) for (const e of song.events) voices.play(e, (e.step + again * song.steps) * stepDur, stepDur);
  const twice = await ctx.startRendering();
  const once = ctx.createBuffer(1, round, rate);
  once.copyToChannel(twice.getChannelData(0).subarray(round), 0);
  return once;
}

class MusicPlayer {
  private song?: Song;
  private source?: AudioBufferSourceNode;
  private ctx?: AudioContext;
  private readonly written = new Map<Song, Promise<AudioBuffer>>();

  /** Starts a song from the top, or carries on if it is already playing. It may be called at every frame. */
  play(song: Song): void {
    const { ctx } = audio;
    // The engine can replace a context that got stuck, and then the song starts again in the new one.
    if (!audio.ready || !ctx || (this.song === song && this.ctx === ctx)) return;
    this.stop();
    this.song = song;
    this.ctx = ctx;
    this.get(song, ctx.sampleRate).then(
      (buffer) => {
        if (this.song !== song || this.ctx !== ctx || this.source) return;
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        source.connect(audio.musicBus!);
        source.start();
        this.source = source;
      },
      // No music is better than no game.
      () => this.written.delete(song),
    );
  }

  stop(): void {
    this.source?.stop();
    this.source?.disconnect();
    this.source = this.song = undefined;
  }

  private get(song: Song, rate: number): Promise<AudioBuffer> {
    const had = this.written.get(song);
    this.written.delete(song);
    const buffer = had ?? write(song, rate);
    this.written.set(song, buffer);
    for (const old of [...this.written.keys()].slice(0, -KEPT)) this.written.delete(old);
    return buffer;
  }
}

export const music = new MusicPlayer();
