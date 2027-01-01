import Phaser from 'phaser';
import { music } from '../audio/music';
import { sfx } from '../audio/sfx';
import { STORY } from '../audio/songs';
import { VIEW } from '../config';
import { CLASSES } from '../game/levels';
import type { PersonId } from '../game/people';
import { freshMenu, readPick } from '../input/menu';
import { storage } from '../storage';
import { STR } from '../strings';
import { fitCamera } from '../view';
import { Scenery } from '../views/scenery';
import { place } from '../views/project';
import { INK, Layer } from '../views/ui';
import { extra, loadPeople, row, sheetsOf } from '../views/wardrobe';
import { Words } from '../views/words';

/** Seconds a picture stays once its words are written, if nobody presses anything. */
const STAYS = 3.4;
/** The pictures lie between these rows, and the words under them. */
const [TOP, LOW] = [6, 182];

type Tick = (t: number, dt: number) => void;

/** How he came to play: six moving pictures with a line under each. Any button goes on, and yellow skips it all. */
export class StoryScene extends Phaser.Scene {
  private after = 'Title';
  private page = 0;
  private t = 0;
  private waited = 0;
  private words!: Words;
  private things: Phaser.GameObjects.GameObject[] = [];
  private tick: Tick = () => undefined;

  constructor() {
    super('Story');
  }

  preload(): void {
    loadPeople(this, ['everybody']);
    const { w, h } = sheetsOf(this);
    if (!this.textures.exists('own')) this.load.spritesheet('own', 'assets/people/own.png', { frameWidth: w, frameHeight: h });
    for (const k of ['beach', 'beach-2', 'poster']) if (!this.textures.exists(`story-${k}`)) this.load.image(`story-${k}`, `assets/story/${k}.png`);
  }

  create(data: { next?: string }): void {
    this.after = data.next ?? 'Title';
    fitCamera(this).setBackgroundColor('#120e16');
    row(this, 'menina', 'hibisco', 'bia');
    row(this, 'vovo', 'mar', 'vovo');
    row(this, 'disco', 'caju', 'disco');
    row(this, 'adorninho', 'hibisco', 'him');
    this.things = [];
    const ui = new Layer(this);
    ui.add(this.add.rectangle(0, 0, VIEW, TOP, INK.dark).setOrigin(0, 0));
    ui.add(this.add.rectangle(0, LOW, VIEW, VIEW - LOW, INK.dark).setOrigin(0, 0), ui.depth - 0.4);
    this.words = new Words(ui, VIEW / 2, LOW + 4);
    ui.legend([
      { intents: ['power'], text: STR.story.next },
      { intents: ['touch'], text: STR.story.skip },
    ]);
    freshMenu();
    this.open(0);
  }

  override update(_time: number, deltaMs: number): void {
    music.play(STORY);
    const dt = Math.min(0.05, deltaMs / 1000);
    this.t += dt;
    this.tick(this.t, dt);
    this.words.update(dt);
    if (this.words.done) this.waited += dt;
    const { go, back } = readPick();
    if (back) this.leave();
    else if (go && !this.words.done) this.words.finish();
    else if (go || this.waited > STAYS) {
      if (go) sfx('blip');
      if (this.page + 1 < STR.story.captions.length) this.open(this.page + 1);
      else this.leave();
    }
  }

  private leave(): void {
    sfx('confirm');
    storage.saveSeenStory();
    this.scene.start(this.after);
  }

  // ------------------------------------------------------------------ the pictures

  private put<T extends Phaser.GameObjects.GameObject & { setDepth(d: number): unknown }>(o: T, depth: number): T {
    o.setDepth(depth);
    this.things.push(o);
    return o;
  }

  /** Somebody, by where the feet are. The shadow goes along. */
  private body(key: string, x: number, y: number, flip = false): (x: number, y: number, frame: number) => void {
    const s = sheetsOf(this);
    const shade = this.put(this.add.ellipse(x, y, 27, 8, 0x603628, 0.38), 9);
    const him = this.put(this.add.sprite(x, y, key, 0).setOrigin(0.5, s.feet / s.h).setFlipX(flip), 10 + y);
    return (px, py, frame) => {
      shade.setPosition(px, y);
      him.setPosition(Math.round(px), Math.round(py)).setFrame(frame);
    };
  }

  private own(move: string, t: number, round = true): number {
    const c = sheetsOf(this).own[move]!;
    const i = Math.max(0, Math.floor((t * 1000) / c.ms));
    return c.at + (round ? i % c.n : Math.min(i, c.n - 1));
  }

  private label(x: number, y: number, s: string, tint: number, font: 'arcade' | 'tiny', depth: number, wide = 999): Phaser.GameObjects.BitmapText {
    const t = this.put(this.add.bitmapText(x, y, font, s).setOrigin(0, 0).setTint(tint), depth);
    if (t.width > wide) t.setFont('tiny');
    t.x = Math.round(x - t.width / 2);
    return t;
  }

  /** What somebody says or thinks, in a white balloon over the head. The tail points down at `x`. */
  private balloon(x: number, y: number, s: string, tint: number = INK.dark): Phaser.GameObjects.Container {
    const words = this.add.bitmapText(0, 0, 'arcade', s).setOrigin(0, 0).setTint(tint);
    const w = words.width + 9;
    words.setPosition(Math.round(-words.width / 2) + 1, -17);
    const back = this.add.graphics();
    back.fillStyle(INK.dark, 1).fillRoundedRect(-w / 2 - 1, -22, w + 2, 18, 4).fillTriangle(-5, -5, 5, -5, 0, 2);
    back.fillStyle(0xffffff, 1).fillRoundedRect(-w / 2, -21, w, 16, 3).fillTriangle(-3, -5, 3, -5, 0, 0);
    return this.put(this.add.container(x, y, [back, words]), 400);
  }

  private sea(n: 1 | 2): void {
    this.put(this.add.image(0, TOP, n === 1 ? 'story-beach' : 'story-beach-2').setOrigin(0, 0), 1);
  }

  private ball(): Phaser.GameObjects.Sprite {
    return this.put(this.add.sprite(-20, 0, 'ball', 0), 390);
  }

  private open(page: number): void {
    for (const o of this.things) o.destroy();
    this.things = [];
    this.page = page;
    this.t = this.waited = 0;
    this.tick = () => undefined;
    this.words.say(STR.story.captions[page]!);
    [() => this.sunday(), () => this.falls(), () => this.asked(), () => this.first(), () => this.poster(), () => this.ready()][page]!();
    this.tick(0, 0);
  }

  /** He walks along the sea, and something knocks where he cannot see it. */
  private sunday(): void {
    this.sea(1);
    const him = this.body('own', -20, 170);
    const tocs = [0, 1].map((i) => this.put(this.add.bitmapText(196 - i * 6, 92 + i * 22, 'arcade', 'TOC!').setTint(INK.yellow).setDropShadow(1, 1, 0x3a1038, 1), 400));
    let was = -1;
    this.tick = (t) => {
      const k = Math.min(1, t / 2.6);
      him(-20 + k * 120, 170, this.own(k < 1 ? 'walk' : 'idle', t));
      const beat = Math.floor(t / 0.55);
      if (beat !== was && t > 0.5) sfx(beat % 2 ? 'volley' : 'soft');
      was = beat;
      tocs.forEach((w, i) => w.setVisible(t > 0.5 && beat % 2 === i && t % 0.55 < 0.42));
    };
  }

  /** A ball comes over in a long arc and stays where it falls: sand. */
  private falls(): void {
    this.sea(2);
    const him = this.body('own', 96, 170);
    const ball = this.ball();
    const mark = this.balloon(96, 116, '!', 0xc82a40);
    const FALL = 1.3;
    let down = false;
    this.tick = (t) => {
      const k = Math.min(1, t / FALL);
      ball.setPosition(250 - k * 124, 60 + 112 * k - 4 * 46 * k * (1 - k)).setFrame(k < 1 ? Math.floor(t * 12) % 8 : 2);
      if (k >= 1 && !down) {
        sfx('land');
        sfx('wow');
      }
      down = k >= 1;
      him(96, 170, this.own('idle', t));
      mark.setVisible(down && t < FALL + 1.9).setY(116 - Math.max(0, 1 - (t - FALL) * 6) * 8);
    };
  }

  private asked(): void {
    this.sea(2);
    const him = this.body('own', 84, 170);
    const bia = this.body('bia', 168, 168, true);
    const pal = this.body('vovo', 214, 152, true);
    const ball = this.ball().setPosition(112, 171).setFrame(2);
    const says = this.balloon(152, 112, STR.story.call);
    this.tick = (t) => {
      him(84, 170, this.own(t > 2.4 ? 'hold' : 'idle', t));
      // She gives him the racket, and he has it.
      bia(168 - Math.min(1, t / 0.6) * 20, 168, extra(t > 2.4 && t < 3.6 ? 'celebrate' : 'stand', t));
      pal(214, 152, extra('stand', t + 0.3));
      ball.setVisible(t < 2.4);
      says.setVisible(t > 0.7 && t < 5);
    };
    this.time.delayedCall(2400, () => this.page === 2 && sfx('confirm'));
  }

  /** The ball comes, he swings, and everybody sees where it goes. */
  private first(): void {
    this.sea(1);
    const crowd: Array<[string, PersonId, number, number]> = [['bia', 'menina', 30, 146], ['vovo', 'vovo', 198, 140], ['disco', 'disco', 224, 152]];
    const fans = crowd.map(([key, , x, y]) => ({ x, y, at: this.body(key, x, y, x > 120) }));
    const him = this.body('own', 104, 172);
    const ball = this.ball();
    const wows = STR.story.wow.map((w, i) => this.balloon([34, 190, 128][i]!, [88, 82, 58][i]!, w).setVisible(false));
    const LOOP = 3.2;
    const MEETS = 1;
    let hit = false;
    this.tick = (time) => {
      const t = time % LOOP;
      if (t < 0.3) hit = false;
      if (t < MEETS) {
        const k = t / MEETS;
        ball.setPosition(250 - k * 122, 70 + 66 * k - 4 * 22 * k * (1 - k));
        him(104, 172, t > MEETS - 0.12 ? this.own('forehand', t - MEETS + 0.12, false) : this.own('ready', t));
      } else {
        if (!hit) {
          sfx('smash');
          sfx('wow');
        }
        hit = true;
        const k = t - MEETS;
        ball.setPosition(128 + k * 260, 136 - k * 190);
        him(104, 172, t < MEETS + 0.35 ? this.own('forehand', t - MEETS + 0.12, false) : this.own('celebrate', t));
      }
      ball.setFrame(Math.floor(t * 14) % 8);
      const amazed = time > MEETS;
      fans.forEach((f, i) => f.at(f.x, f.y - (amazed ? Math.abs(Math.sin((time + i * 0.2) * 5)) * 5 : 0), extra(amazed ? 'celebrate' : 'stand', time + i * 0.13)));
      wows.forEach((w, i) => w.setVisible(amazed && time > MEETS + i * 0.45));
    };
  }

  private poster(): void {
    this.put(this.add.rectangle(0, TOP, VIEW, LOW - TOP, 0x1b7c78).setOrigin(0, 0), 2);
    const boards = this.put(this.add.graphics(), 2.1);
    for (let x = 0; x < VIEW; x += 30) boards.fillStyle(0x125a58, 1).fillRect(x, TOP, 2, LOW - TOP).fillStyle(0x2a9690, 1).fillRect(x + 2, TOP, 1, LOW - TOP);
    const [x, y] = [VIEW / 2, 19];
    const [name, cup, classes, friend] = STR.story.poster;
    const all = [
      this.put(this.add.image(x, y, 'story-poster').setOrigin(0.5, 0), 3),
      this.label(x, y + 10, name!, INK.white, 'arcade', 4, 96),
      this.label(x, y + 122, cup!, INK.yellow, 'arcade', 4, 96),
      this.label(x, y + 131, classes!, INK.white, 'tiny', 4),
      this.label(x, y + 138, friend!, INK.white, 'tiny', 4),
    ];
    // The view comes closer to it.
    const from = all.map((o) => ({ x: o.x, y: o.y }));
    this.tick = (t) => {
      const s = 0.4 + 0.6 * (1 - (1 - Math.min(1, t / 0.5)) ** 3);
      all.forEach((o, i) => o.setScale(s).setPosition(x + (from[i]!.x - x) * s, 94 + (from[i]!.y - 94) * s));
      (all[2] as Phaser.GameObjects.BitmapText).setTint(Math.floor(t * 4) % 2 ? INK.white : INK.yellow);
    };
  }

  /** The court itself, the two of them on it, and the five classes coming down over the net. */
  private ready(): void {
    const before = new Set(this.children.list);
    const court = new Scenery(this, 'beach');
    for (const o of this.children.list) if (!before.has(o)) this.things.push(o);
    const [a, b] = [place(1, 1.9), place(-1, 1.9)];
    const him = this.body('him', a.x, a.y);
    const bia = this.body('bia', b.x, b.y);
    const badges = CLASSES.map((_, i) => this.put(this.add.image(0, 0, 'badges', i).setScale(1.5), 1200));
    this.tick = (t, dt) => {
      court.update(dt, t);
      him(a.x, a.y, extra(t % 3 < 1 ? 'celebrate' : 'stand', t));
      bia(b.x, b.y, extra(t % 3 < 1 ? 'celebrate' : 'stand', t + 0.3));
      badges.forEach((s, i) => {
        const k = Math.min(1, Math.max(0, (t - 0.3 - i * 0.22) * 4));
        s.setPosition(40 + i * 40, 62 - i * 6 + (1 - k) * -26).setAlpha(k);
      });
    };
  }
}
