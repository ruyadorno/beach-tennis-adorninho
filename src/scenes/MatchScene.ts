import Phaser from 'phaser';
import { DEBUG } from '../app';
import { music } from '../audio/music';
import { sfx } from '../audio/sfx';
import { BATUCADA } from '../audio/songs';
import { VIEW } from '../config';
import { Match, type MatchEvent } from '../game/match';
import { Controls } from '../input/controls';
import { intents } from '../input/intents';
import { keys } from '../input/keys';
import { freshMenu, readMenu } from '../input/menu';
import { thumb } from '../input/thumb';
import { STR } from '../strings';
import { SERVE } from '../tuning';
import { hud } from '../ui/hud';
import { fitCamera } from '../view';
import { Court } from '../views/court';
import { place } from '../views/project';
import { SPARKS } from '../views/sand';
import { INK, Layer } from '../views/ui';

/** The match is worked out in steps of this many seconds, whatever the screen does. */
const STEP = 1 / 120;
const PAIR = [0xff3f8e, 0x1fd0c8] as const;

/** One match: the game's rules (`src/game/match.ts`) played by whoever holds the buttons, and the picture of it. */
export class MatchScene extends Phaser.Scene {
  match!: Match;
  private controls!: Controls;
  private court!: Court;
  private ui!: Layer;
  private board!: Phaser.GameObjects.Graphics;
  private scores: Array<{ games: Phaser.GameObjects.BitmapText; points: Phaser.GameObjects.BitmapText }> = [];
  private g!: Phaser.GameObjects.Graphics;
  private big!: Phaser.GameObjects.BitmapText;
  private small!: Phaser.GameObjects.BitmapText;
  private bigFor = 0;
  /** What Adorninho's timing was, over his head for a moment. */
  private note!: Phaser.GameObjects.BitmapText;
  private noteFor = 0;
  private bubble!: Phaser.GameObjects.Graphics;
  private words!: Phaser.GameObjects.BitmapText;
  private bubbleFor = 0;
  private hint!: Phaser.GameObjects.BitmapText;
  private result?: Layer;
  private choices: Phaser.GameObjects.BitmapText[] = [];
  private chosen = 0;
  private rest = 0;

  constructor() {
    super('Match');
  }

  create(): void {
    const params = new URLSearchParams(location.search);
    fitCamera(this).setBackgroundColor('#120e16');
    this.match = new Match({ seed: (DEBUG && Number(params.get('seed'))) || Date.now() >>> 0, auto: DEBUG && params.has('auto') });
    this.controls = new Controls(thumb, intents, keys, () => navigator.getGamepads?.() ?? []);
    this.court = new Court(this, this.match);
    this.rest = this.bigFor = this.noteFor = this.bubbleFor = this.chosen = 0;
    this.result = undefined;

    const ui = (this.ui = new Layer(this));
    ui.panel(3, 3, 90, 25, 0.86);
    this.board = ui.add(this.add.graphics());
    this.scores = ([0, 1] as const).map((side) => {
      const y = 7 + side * 10;
      const [a, b] = this.match.pair(side);
      ui.text(13, y + 1, `${a.code} ${b.code}`, INK.white, 'tiny', 0);
      return { games: ui.text(56, y, '0', 0xbeb4f0, 'arcade', 0), points: ui.text(72, y, '0', INK.yellow, 'arcade', 0) };
    });
    this.g = ui.add(this.add.graphics());
    this.big = ui.text(VIEW / 2, 34, '', INK.yellow).setScale(2);
    this.small = ui.text(VIEW / 2, 53, '', INK.white);
    this.hint = ui.text(VIEW / 2, 227, STR.match.hold, INK.white, 'tiny');
    this.note = ui.text(0, 0, '', INK.white, 'tiny');
    this.bubble = ui.add(this.add.graphics());
    this.words = ui.text(0, 0, STR.call, INK.dark);
    this.tell();
    if (this.match.mine) this.say(STR.match.serve, 1.6);
    freshMenu();
  }

  override update(_time: number, deltaMs: number): void {
    music.play(BATUCADA);
    const dt = Math.min(0.1, deltaMs / 1000);
    for (this.rest += dt; this.rest >= STEP; this.rest -= STEP) {
      this.match.step(STEP, this.controls.read());
      for (const e of this.match.take()) this.hear(e);
    }
    this.court.update(dt, this.match.phase !== 'over');
    this.dress(dt);
    if (this.match.phase === 'over') this.choose();
  }

  // ------------------------------------------------------------------ what happens

  private hear(e: MatchEvent): void {
    const { sand, beach } = this.court;
    const m = this.match;
    switch (e.what) {
      case 'toss':
        sfx('toss');
        break;
      case 'hit':
        sfx(e.shot === 'smash' ? 'smash' : e.shot === 'volley' || e.shot === 'serve' ? 'volley' : 'soft');
        sand.puff(e.x, e.d, e.shot === 'smash' ? 14 : 4, SPARKS, e.z);
        if (e.shot === 'smash') this.cameras.main.shake(90, 0.004);
        break;
      case 'timing':
        this.remark(STR.timing[e.how], e.how === 'best' ? INK.yellow : INK.pink);
        if (e.how === 'best') sfx('best');
        break;
      case 'dive':
        sfx('dive');
        sand.puff(e.by.x, e.by.d, 14);
        sand.dent(e.by.x, e.by.d, 22);
        break;
      case 'jump':
        sand.puff(e.by.x, e.by.d, 6);
        break;
      case 'land':
        sfx('land');
        sand.puff(e.x, e.d, 16);
        sand.dent(e.x, e.d);
        break;
      case 'net':
      case 'cord':
        sfx(e.what);
        beach.shake();
        break;
      case 'leave':
        if (e.by.side === 0) this.bubbleFor = 1.1;
        break;
      case 'point':
        this.point(e);
        break;
      case 'ready':
        if (m.score.deciding) this.say(STR.match.deciding, 1.4);
        else if (m.mine) this.say(STR.match.serve, 1.2);
        break;
    }
    this.tell();
  }

  private point({ to, why, won }: Extract<MatchEvent, { what: 'point' }>): void {
    const W = STR.match;
    const ours = to === 0;
    const what = why === 'winner' && !ours ? W.theirs : W[why];
    if (won === 'point') this.say(what, 1.3, ours || why === 'winner' ? '' : W.theirs);
    else if (won === 'game') this.say(ours ? W.game : W.theirGame, 2.2, what === W.theirs ? '' : what);
    else this.say(ours ? STR.over.won : STR.over.lost, 2);
    if (won === 'match') sfx(ours ? 'won' : 'over');
    sfx(ours ? 'roar' : 'groan');
  }

  /** The board in the corner and the displays on the console. */
  private tell(): void {
    const { score, points } = this.match;
    const called = [score.called(0), score.called(1)] as const;
    this.scores.forEach((s, i) => {
      s.games.setText(String(score.games[i]));
      s.points.setText(called[i]!);
      s.points.x = 89 - s.points.width;
    });
    const g = this.board.clear();
    for (const side of [0, 1] as const) {
      g.fillStyle(PAIR[side], 1).fillRect(7, 7 + side * 10, 3, 7);
      if (this.match.server.side === side) g.fillStyle(0xdde21a, 1).fillRect(48, 9 + side * 10, 3, 3).fillStyle(0xfe7d01, 1).fillRect(50, 9 + side * 10, 1, 3);
    }
    hud.set({ score: points, games: score.games, points: called });
  }

  private say(words: string, seconds: number, under = ''): void {
    this.big.setText(words).setScale(words.length > 13 ? 1 : 2);
    this.big.x = Math.round((VIEW - this.big.width) / 2);
    this.small.setText(under);
    this.small.x = Math.round((VIEW - this.small.width) / 2);
    this.bigFor = seconds;
  }

  private remark(words: string, tint: number): void {
    this.note.setText(words).setTint(tint);
    this.noteFor = 0.7;
  }

  /** What is written over the picture. */
  private dress(dt: number): void {
    const m = this.match;
    this.bigFor -= dt;
    const up = this.bigFor > 0;
    this.big.setVisible(up).setTint(Math.floor(this.bigFor * 8) % 2 ? INK.white : INK.yellow);
    this.small.setVisible(up);
    this.hint.setVisible(m.mine && m.charge === undefined);

    const hero = place(m.hero.x, m.hero.d);
    this.noteFor -= dt;
    this.note.setVisible(this.noteFor > 0);
    this.note.setPosition(Math.round(Math.min(VIEW - this.note.width - 2, Math.max(2, hero.x - this.note.width / 2))), Math.round(hero.y + 4));

    const g = this.g.clear();
    // Yellow and white are lost on the sand, so words have the dark behind them.
    if (up) g.fillStyle(INK.dark, 0.72).fillRect(0, 31, VIEW, this.small.text ? 33 : 21);
    if (this.hint.visible) g.fillStyle(INK.dark, 0.72).fillRect(this.hint.x - 5, this.hint.y - 3, this.hint.width + 9, 13);
    if (this.noteFor > 0) g.fillStyle(INK.dark, 0.85).fillRect(this.note.x - 3, this.note.y - 2, this.note.width + 5, 11);
    if (m.charge !== undefined) {
      const w = 40;
      const [x, y] = [Math.round(hero.x - w / 2), Math.round(hero.y + 6)];
      const [lo, hi] = SERVE.best;
      g.fillStyle(INK.dark, 1).fillRect(x - 1, y - 1, w + 2, 6);
      g.fillStyle(0x4a3a78, 1).fillRect(x, y, w, 4).fillStyle(0x2f7a58, 1).fillRect(x + w * lo, y, w * (hi - lo), 4);
      g.fillStyle(m.charge > hi ? 0xff4a3a : m.charge >= lo ? 0x46d873 : INK.yellow, 1).fillRect(x, y, Math.round(w * m.charge), 4);
    }

    this.bubbleFor -= dt;
    const b = this.bubble.clear();
    this.words.setVisible(this.bubbleFor > 0);
    if (this.bubbleFor <= 0) return;
    const at = place(m.mate.x, m.mate.d, m.mate.z);
    const w = this.words.width + 9;
    const x = Math.round(Math.min(VIEW - w - 4, Math.max(4, at.x - w / 2)));
    const y = Math.round(at.y - 72);
    b.fillStyle(INK.dark, 1).fillRoundedRect(x - 1, y - 1, w + 2, 17, 3).fillTriangle(at.x - 5, y + 14, at.x + 5, y + 14, at.x, y + 21);
    b.fillStyle(INK.white, 1).fillRoundedRect(x, y, w, 15, 3).fillTriangle(at.x - 3, y + 14, at.x + 3, y + 14, at.x, y + 19);
    this.words.setPosition(x + 5, y + 4).setDepth(this.ui.depth + 1);
  }

  // ------------------------------------------------------------------ the match is over

  private choose(): void {
    const m = this.match;
    if (!this.result) {
      if (m.since < 2.2) return;
      const [us, them] = m.score.games;
      const won = m.score.winner === 0;
      const l = (this.result = new Layer(this, 2200));
      l.shade(0.3);
      l.panel(28, 34, 184, 150);
      l.text(VIEW / 2, 44, won ? STR.over.won : STR.over.lost, won ? INK.yellow : INK.pink);
      const score = l.text(0, 0, `${us}-${them}`, INK.white).setScale(2);
      score.setPosition(Math.round((VIEW - score.width) / 2), 64);
      const row = (y: number, name: string, value: string): void => {
        l.text(44, y, name, INK.white, 'tiny', 0);
        l.text(196, y, value, INK.yellow, 'tiny', 1);
      };
      row(94, STR.over.rally, String(m.longest));
      row(108, STR.over.score, String(m.points));
      this.choices = [STR.over.again, STR.over.title].map((w, i) => l.text(VIEW / 2, 136 + i * 18, w));
      l.legend([
        { intents: ['stick'], text: STR.title.choose },
        { intents: ['touch', 'power'], text: STR.title.ok },
      ]);
      this.bigFor = 0;
      freshMenu();
      return;
    }
    const { step, ok } = readMenu();
    if (step) {
      this.chosen = 1 - this.chosen;
      sfx('blip');
    }
    this.choices.forEach((c, i) => c.setTint(i === this.chosen ? INK.yellow : INK.dim));
    if (!ok) return;
    sfx('confirm');
    if (this.chosen === 0) this.scene.restart();
    else this.scene.start('Title');
  }

  /** True while there is something to miss, so that looking away pauses it. */
  get playing(): boolean {
    return this.match !== undefined && this.match.phase !== 'over';
  }
}
