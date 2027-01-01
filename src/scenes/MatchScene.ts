import Phaser from 'phaser';
import { DEBUG } from '../app';
import { music } from '../audio/music';
import { sfx } from '../audio/sfx';
import { ARENA, BAIAO } from '../audio/songs';
import { VIEW } from '../config';
import { isoDay } from '../game/leaderboard';
import { Match, type MatchEvent, PAIRS, REST } from '../game/match';
import { colourOf } from '../game/outfits';
import type { Player } from '../game/player';
import type { PersonId } from '../game/people';
import { type Instant, Replay, Tape, worth } from '../game/replay';
import { type Run, gamesOf, isChampion, isIn, levelOf, newRun, played, reachedBy } from '../game/run';
import { fill, points } from '../game/share';
import { type StickerId, addStickers, earnedBy, earnedIn } from '../game/stickers';
import { Controls } from '../input/controls';
import { intents } from '../input/intents';
import { keys } from '../input/keys';
import { freshMenu, readPick } from '../input/menu';
import { thumb } from '../input/thumb';
import { storage } from '../storage';
import { STR } from '../strings';
import { MATCH, REPLAY } from '../tuning';
import { hud } from '../ui/hud';
import { fitCamera } from '../view';
import { Court } from '../views/court';
import { place } from '../views/project';
import { lookOf } from '../views/scenery';
import { hear } from '../views/show';
import { StickerToast } from '../views/stickerToast';
import { INK, Layer, serveBar } from '../views/ui';
import { HEAD, dressFour, far, loadPeople, near, sheetsOf, tidy } from '../views/wardrobe';

/** The match is worked out in steps of this many seconds, whatever the screen does. */
const STEP = 1 / 120;

export interface MatchData {
  /** A match of this run. With neither, it is the run that was kept. */
  run?: Run;
  /** For as long as he likes, against the first pair, and nothing counts. */
  practice?: boolean;
}

/** One match: the game's rules (`src/game/match.ts`) played by whoever holds the buttons, and the picture of it off the tape. */
export class MatchScene extends Phaser.Scene {
  match!: Match;
  practising = false;
  private run!: Run;
  private level = 0;
  private controls!: Controls;
  private court!: Court;
  private tape = new Tape();
  private replay?: Replay;
  /** The buttons are still down from something else. */
  private deaf = false;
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
  private speaker!: Player;
  private hint!: Phaser.GameObjects.BitmapText;
  private again?: { rows: Layer; pause: Phaser.GameObjects.BitmapText };
  private toast!: StickerToast;
  private result?: Layer;
  private ended = false;
  private rest = 0;
  private keep = 0;

  constructor() {
    super('Match');
  }

  init({ run, practice }: MatchData): void {
    const params = new URLSearchParams(location.search);
    const kept = run ?? storage.run();
    this.practising = practice ?? false;
    if (!kept || this.practising) {
      const last = storage.lastPick();
      this.run = { ...newRun('hibisco', 'menina', 1), ...(last.outfit ? { outfit: last.outfit as Run['outfit'] } : {}) };
      if (this.practising) this.run.pairs[0] = [PAIRS[2], PAIRS[3]];
      if (this.run.wear[0] === this.run.outfit) this.run.wear[0] = this.run.outfit === 'mar' ? 'hibisco' : 'mar';
    } else this.run = kept;
    this.level = (DEBUG && Number(params.get('level'))) || levelOf(this.run);
  }

  /** The four of them, Adorninho first. */
  private get people(): readonly ['adorninho', PersonId, PersonId, PersonId] {
    return ['adorninho', this.run.mate, ...this.run.pairs[this.level]!];
  }

  preload(): void {
    const [a, b, c, d] = this.people;
    loadPeople(this, [near(a), near(b), far(c), far(d)]);
  }

  create(): void {
    const params = new URLSearchParams(location.search);
    const { run, level } = this;
    fitCamera(this).setBackgroundColor('#120e16');
    this.match = new Match({ seed: (DEBUG && Number(params.get('seed'))) || Date.now() >>> 0, auto: DEBUG && params.has('auto'), people: this.people, level, games: this.practising ? 999 : gamesOf(level) });
    const so = this.practising ? undefined : storage.match(run);
    if (so) this.match.restore(so);
    this.controls = new Controls(thumb, intents, keys, () => navigator.getGamepads?.() ?? []);
    this.court = new Court(this, lookOf(level), dressFour(this, this.people, run.outfit, run.wear[level]!));
    tidy(this);
    this.tape = new Tape();
    this.tape.record(this.match);
    this.rest = this.bigFor = this.noteFor = this.bubbleFor = this.keep = 0;
    this.result = this.replay = this.again = undefined;
    this.ended = false;
    this.deaf = true;

    const ui = (this.ui = new Layer(this));
    ui.panel(3, 3, 90, 25, 0.86);
    this.board = ui.add(this.add.graphics());
    this.scores = ([0, 1] as const).map((side) => {
      const y = 7 + side * 10;
      const [a, b] = this.match.pair(side);
      ui.text(13, y + 1, `${a.code} ${b.code}`, INK.white, 'tiny', 0);
      return { games: ui.text(56, y, '0', 0xbeb4f0, 'arcade', 0), points: ui.text(72, y, '0', INK.yellow, 'arcade', 0) };
    });
    if (this.practising) {
      const w = ui.text(234, 9, STR.match.practice, INK.white, 'tiny', 1);
      ui.add(this.add.rectangle(w.x - 5, 6, w.width + 9, 13, INK.dark, 0.72).setOrigin(0, 0), ui.depth - 0.2);
    } else ui.add(this.add.image(222, 12, 'badges', level));
    this.g = ui.add(this.add.graphics());
    this.big = ui.text(VIEW / 2, 34, '', INK.yellow).setScale(2);
    this.small = ui.text(VIEW / 2, 53, '', INK.white);
    this.hint = ui.text(VIEW / 2, 227, STR.match.hold, INK.white, 'tiny');
    this.note = ui.text(0, 0, '', INK.white, 'tiny');
    this.bubble = ui.add(this.add.graphics());
    this.words = ui.text(0, 0, '', INK.dark);
    this.speaker = this.match.mate;
    this.toast = new StickerToast(this);
    this.tell();
    if (this.match.mine) this.say(STR.match.serve, 1.6);
    freshMenu();
  }

  override update(_time: number, deltaMs: number): void {
    music.play(this.level < 2 ? BAIAO : ARENA);
    const dt = Math.min(0.1, deltaMs / 1000);
    this.toast.update(dt);
    if (this.replay) this.look(this.replay, dt);
    else this.live(dt);
    this.dress(dt);
    if (this.match.phase === 'over' && !this.replay) this.over(dt);
  }

  private live(dt: number): void {
    const m = this.match;
    for (this.rest += dt; this.rest >= STEP; this.rest -= STEP) {
      // On the page with the result a press is for the page.
      let order = this.result ? REST : this.controls.read();
      if (this.deaf) {
        if (order.touch || order.power) order = { ...REST, x: order.x, y: order.y };
        else this.deaf = false;
      }
      m.step(STEP, order);
      const events = m.take();
      this.tape.record(m, events);
      for (const e of events) this.hear(e);
    }
    this.court.update(this.tape.instants.at(-1)!, dt, m.phase !== 'over');
    this.keep += dt;
    if (this.keep > 1 && m.phase !== 'over') {
      this.keep = 0;
      if (!this.practising) storage.saveMatch(this.run, m.saved());
    }
    if (m.since > REPLAY.wait && m.since - dt <= REPLAY.wait && worth(m)) this.rewind();
  }

  // ------------------------------------------------------------------ what happens

  private hear(e: MatchEvent): void {
    const m = this.match;
    hear(this, this.court, e);
    switch (e.what) {
      case 'timing':
        this.remark(STR.timing[e.how], e.how === 'best' ? INK.yellow : INK.pink);
        if (e.how === 'best') sfx('best');
        break;
      case 'call':
        if (e.by.side === 1) break;
        this.speaker = e.by;
        this.words.setText(STR.call[e.say]);
        this.bubbleFor = e.say === 'leave' ? 1.1 : 0.7;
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

  private point({ to, why, won, by }: Extract<MatchEvent, { what: 'point' }>): void {
    const W = STR.match;
    const m = this.match;
    const ours = to === 0;
    const shot = m.last?.shot;
    // A point of ours is called by what won it.
    const named = why === 'winner' && by.side === 0 && (shot === 'smash' || shot === 'gancho' || shot === 'veronica' || shot === 'dive') ? W[shot] : undefined;
    const what = why === 'winner' && !ours ? W.theirs : (named ?? W[why]);
    const long = m.rally >= REPLAY.rally ? fill(W.rally, { n: m.rally }) : '';
    if (won === 'point') this.say(what, 1.3, long || (ours || why === 'winner' ? '' : W.theirs));
    else if (won === 'game') this.say(ours ? W.game : W.theirGame, 2.2, what === W.theirs ? '' : what);
    else this.say(ours ? STR.tally.title : W.theirGame, 2);
    if (won === 'game' && ours) sfx('tap');
    if (won === 'match') sfx(ours ? 'won' : 'over');
    sfx(ours ? 'roar' : 'groan');
    if (ours) this.court.scenery.cheer();
    if (!this.practising) this.earn(earnedIn(m.tally));
    // What the point did is kept before anybody can walk out of it.
    if (!this.practising && won !== 'match') storage.saveMatch(this.run, m.saved());
  }

  private earn(ids: readonly StickerId[]): void {
    // A game somebody steers from the console earns nothing.
    if (DEBUG) return;
    const { album, fresh } = addStickers(storage.album(), ids, isoDay());
    if (!fresh.length) return;
    storage.saveAlbum(album);
    this.toast.push(fresh);
  }

  /** The board in the corner and the displays on the console. */
  private tell(): void {
    const { score, server } = this.match;
    const called = [score.called(0), score.called(1)] as const;
    this.scores.forEach((s, i) => {
      s.games.setText(String(score.games[i]! % 10));
      s.points.setText(called[i]!);
      s.points.x = 89 - s.points.width;
    });
    const g = this.board.clear();
    for (const side of [0, 1] as const) {
      g.fillStyle(colourOf(side ? this.run.wear[this.level]! : this.run.outfit), 1).fillRect(7, 7 + side * 10, 3, 7);
      if (server.side === side) g.fillStyle(0xdde21a, 1).fillRect(48, 9 + side * 10, 3, 3).fillStyle(0xfe7d01, 1).fillRect(50, 9 + side * 10, 1, 3);
    }
    hud.set({ score: this.practising ? 0 : this.run.points + this.match.points, match: this.level + 1, games: score.games, points: called });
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
    const live = !this.replay;
    this.bigFor -= dt;
    const up = this.bigFor > 0 && live;
    this.big.setVisible(up).setTint(Math.floor(this.bigFor * 8) % 2 ? INK.white : INK.yellow);
    this.small.setVisible(up);
    this.hint.setVisible(live && m.mine && m.charge === undefined);

    const hero = place(m.hero.x, m.hero.d);
    this.noteFor -= dt;
    this.note.setVisible(live && this.noteFor > 0);
    this.note.setPosition(Math.round(Math.min(VIEW - this.note.width - 2, Math.max(2, hero.x - this.note.width / 2))), Math.round(hero.y + 4));

    const g = this.g.clear();
    // Yellow and white are lost on the sand, so words have the dark behind them.
    if (up) g.fillStyle(INK.dark, 0.72).fillRect(0, 31, VIEW, this.small.text ? 33 : 21);
    if (this.hint.visible) g.fillStyle(INK.dark, 0.72).fillRect(this.hint.x - 5, this.hint.y - 3, this.hint.width + 9, 13);
    if (this.note.visible) g.fillStyle(INK.dark, 0.85).fillRect(this.note.x - 3, this.note.y - 2, this.note.width + 5, 11);
    if (m.charge !== undefined) serveBar(g, hero.x, hero.y, m.charge);

    this.bubbleFor -= dt;
    const b = this.bubble.clear();
    const talking = live && this.bubbleFor > 0;
    this.words.setVisible(talking);
    if (!talking) return;
    const at = place(this.speaker.x, this.speaker.d, this.speaker.z);
    const w = this.words.width + 9;
    const x = Math.round(Math.min(VIEW - w - 4, Math.max(4, at.x - w / 2)));
    const y = Math.round(at.y - 72);
    b.fillStyle(INK.dark, 1).fillRoundedRect(x - 1, y - 1, w + 2, 17, 3).fillTriangle(at.x - 5, y + 14, at.x + 5, y + 14, at.x, y + 21);
    b.fillStyle(INK.white, 1).fillRoundedRect(x, y, w, 15, 3).fillTriangle(at.x - 3, y + 14, at.x + 3, y + 14, at.x, y + 19);
    this.words.setPosition(x + 5, y + 4).setDepth(this.ui.depth + 1);
  }

  // ------------------------------------------------------------------ the point again

  private rewind(): void {
    const { hitAt } = this.match;
    const some = this.tape.since(hitAt - REPLAY.before);
    const down = some.find((i) => i.t > hitAt && i.events.some((e) => e.what === 'point'))?.t ?? hitAt;
    const seen = some.filter((i) => i.t <= down + REPLAY.after);
    if (seen.length < 60) return;
    this.replay = new Replay(seen, hitAt);
    const rows = new Layer(this, 2100);
    const title = rows.text(VIEW / 2, 11, STR.replay.title, INK.yellow);
    rows.add(this.add.rectangle(title.x - 6, 6, title.width + 12, 17, INK.dark, 0.8).setOrigin(0, 0), 2099);
    const [, pause] = rows.legend([
      { intents: ['stick'], text: STR.replay.wind },
      { intents: ['touch'], text: STR.replay.pause.length > STR.replay.play.length ? STR.replay.pause : STR.replay.play },
      { intents: ['power'], text: STR.replay.skip },
    ]);
    pause!.setText(STR.replay.pause);
    this.again = { rows, pause: pause! };
    freshMenu();
  }

  /** A point seen again, until it ends or somebody has seen enough. */
  private look(r: Replay, dt: number): void {
    const stick = this.controls.read().x;
    const { go, back } = readPick();
    if (back) {
      r.paused = !r.paused;
      this.again!.pause.setText(r.paused ? STR.replay.play : STR.replay.pause);
      sfx('blip');
    }
    const gone: readonly Instant[] = r.step(dt, stick);
    for (const i of gone) for (const e of i.events) hear(this, this.court, e);
    // Time goes as the tape does, backwards too.
    this.court.update(r.now, Math.abs(r.rate) * dt, false);
    if (!go && !r.done) return;
    this.replay = undefined;
    this.again!.rows.destroy();
    this.again = undefined;
    this.bigFor = 0;
    this.deaf = true;
    freshMenu();
  }

  // ------------------------------------------------------------------ the match is over

  private over(dt: number): void {
    const m = this.match;
    if (!this.ended) {
      this.ended = true;
      this.settle();
    }
    if (this.result) {
      const { go, back } = readPick();
      if (!go && !back) return;
      sfx('confirm');
      if (isChampion(this.run)) this.scene.start('Champion', { run: this.run });
      else this.scene.start('Ladder');
      return;
    }
    // The last point may still be on its way to a second look.
    if (m.since < 2.2 + dt) return;
    if (!isIn(this.run) && !isChampion(this.run)) this.scene.start('GameOver', { run: this.run });
    else this.tally();
  }

  /** The match goes into the run at once, so that closing the page changes nothing. */
  private settle(): void {
    const { games } = this.match.score;
    this.run = played(this.run, games, this.match.points);
    storage.saveRun(isIn(this.run) ? this.run : undefined);
    storage.dropMatch();
    if (games[0] <= games[1]) return;
    const friends = [...new Set([...storage.friends(), this.run.mate])];
    if (!DEBUG) storage.saveFriends(friends);
    this.earn(earnedBy(this.run, friends.length));
  }

  /** A match won: who beat whom, and what it was worth. */
  private tally(): void {
    const m = this.match;
    const T = STR.tally;
    const t = m.tally;
    const l = (this.result = new Layer(this, 2200));
    l.shade(0.25);
    l.panel(18, 34, 204, 138, 0.96);
    l.text(VIEW / 2, 42, T.title, INK.yellow);
    const s = sheetsOf(this);
    ['p0', 'p1', 'p2', 'p3'].forEach((key, i) => {
      const [x, y] = [[28, 55, 160, 187][i]!, 56];
      l.add(this.add.rectangle(x, y, 25, 25, 0xe2be7e).setOrigin(0, 0).setStrokeStyle(1, 0x4a3a8c), l.depth - 0.1);
      const frame = s.moves[i < 2 ? 'celebrate' : 'stand']!.at;
      // Where the head begins in that frame, whose picture is packed without the air round it.
      const top = Math.max(0, this.textures.getFrame(key, frame)!.y - 1) + (i < 2 ? 4 : 1);
      l.add(this.add.sprite(x - HEAD.left + 1, y - top + 1, key, frame).setOrigin(0, 0).setCrop(HEAD.left, top, 24, 24));
    });
    const score = l.text(0, 0, `${m.score.games[0]}-${m.score.games[1]}`).setScale(2);
    score.setPosition(Math.round((VIEW - score.width) / 2) + 1, 61);
    const rows: Array<[string, string]> = [
      [`${T.games}  ${m.score.games[0]} X ${points(MATCH.score.game)}`, points(m.score.games[0] * MATCH.score.game)],
      [`${T.winners}  ${t.winners} X ${MATCH.score.winner}`, points(t.winners * MATCH.score.winner)],
      [`${T.aces}  ${t.aces} X ${MATCH.score.ace}`, points(t.aces * MATCH.score.ace)],
      [T.rally, String(t.longest)],
      [T.all, points(m.points)],
      [T.total, points(this.run.points)],
    ];
    rows.forEach(([name, value], i) => {
      const y = 92 + i * 12 + (i > 3 ? 4 : 0);
      l.text(30, y, name, i > 3 ? INK.white : INK.dim, 'tiny', 0);
      l.text(210, y, value, i > 3 ? INK.yellow : INK.white, 'tiny', 1);
    });
    l.add(this.add.rectangle(30, 139, 180, 1, 0x4a3a8c).setOrigin(0, 0));
    l.legend([{ intents: ['power'], text: T.next[reachedBy(this.run)]! }]);
    this.bigFor = 0;
    freshMenu();
  }

  /** True while there is something to miss, so that looking away pauses it. */
  get playing(): boolean {
    return this.match !== undefined && this.match.phase !== 'over';
  }
}
