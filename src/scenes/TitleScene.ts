import Phaser from 'phaser';
import { music } from '../audio/music';
import { sfx } from '../audio/sfx';
import { TITLE } from '../audio/songs';
import { GAME_URL, SHOWN_ADDRESS, VIEW } from '../config';
import { Match, PAIRS } from '../game/match';
import { Tape } from '../game/replay';
import { levelOf } from '../game/run';
import { fill, points } from '../game/share';
import { STICKERS, countStickers } from '../game/stickers';
import { freshMenu, readMenu } from '../input/menu';
import { storage } from '../storage';
import { STR } from '../strings';
import { hud } from '../ui/hud';
import { paintKeyArt } from '../ui/postcard';
import { shareSheet } from '../ui/share';
import { fitCamera } from '../view';
import { Court } from '../views/court';
import { INK, Layer } from '../views/ui';
import { dressFour, far, loadPeople, near } from '../views/wardrobe';
import { className } from './LadderScene';

type Item = 'play' | 'resume' | 'fresh' | 'practice' | 'story' | 'tips' | 'scores' | 'album' | 'share';
const TOP = 88;
const STEP = 1 / 120;

/** The title: the logo over the beach, a match going on behind it, and the menu. */
export class TitleScene extends Phaser.Scene {
  private match!: Match;
  private tape!: Tape;
  private court!: Court;
  private rest = 0;
  private items: Item[] = [];
  private labels: Phaser.GameObjects.BitmapText[] = [];
  private cursor!: Phaser.GameObjects.BitmapText;
  private line = 12;
  private selected = 0;
  private t = 0;

  constructor() {
    super('Title');
  }

  preload(): void {
    loadPeople(this, [near(PAIRS[0]), near(PAIRS[1]), far(PAIRS[2]), far(PAIRS[3])]);
  }

  create(): void {
    fitCamera(this).setBackgroundColor('#120e16');
    this.t = 0;
    this.selected = 0;
    this.rest = 0;
    // It never ends while somebody looks at the menu.
    this.match = new Match({ seed: Date.now() >>> 0, auto: true, games: 999 });
    this.tape = new Tape();
    this.tape.record(this.match);
    this.court = new Court(this, 'beach', dressFour(this, PAIRS, 'hibisco', 'mar'));

    const run = storage.run();
    this.items = [...(run ? (['resume', 'fresh'] as const) : (['play'] as const)), 'practice', 'story', 'tips', 'scores', 'album', 'share'];
    this.line = run ? 12 : 13;
    const menu = new Layer(this);
    menu.shade(0.4);
    menu.add(this.add.rectangle(22, 60, 196, 16, 0x1a0c30, 0.85).setOrigin(0, 0));
    menu.add(this.add.image(VIEW / 2, 9, 'title').setOrigin(0.5, 0));
    const words = (k: Item): string => {
      if (k === 'album') return `${STR.title.album} ${countStickers(storage.album())}/${STICKERS.length}`;
      return STR.title[k];
    };
    this.labels = this.items.map((k, i) => menu.text(74, TOP + i * this.line, words(k), INK.white, 'arcade', 0));
    const wide = Math.max(...this.labels.map((l) => l.width)) + 34;
    const left = Math.round((VIEW - wide) / 2);
    menu.panel(left, TOP - 7, wide, this.items.length * this.line + 11, 0.9);
    this.labels.forEach((l) => (l.x = left + 22));
    this.cursor = menu.text(left + 8, TOP, '>', INK.yellow, 'arcade', 0);
    const dare = storage.dare();
    menu.text(VIEW / 2, 214, dare ? fill(STR.scores.dare, { name: dare.name, score: points(dare.score) }) : run ? className(levelOf(run)) : SHOWN_ADDRESS, dare ? INK.pink : INK.white, 'tiny');
    menu.legend([
      { intents: ['stick'], text: STR.title.choose },
      { intents: ['touch', 'power'], text: STR.title.ok },
    ]);
    hud.set({ score: run?.points ?? 0, match: run ? levelOf(run) + 1 : 1, games: [0, 0], points: ['0', '0'] });
    freshMenu();
    this.paint();
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => shareSheet.close());
  }

  override update(_time: number, deltaMs: number): void {
    const dt = Math.min(0.05, deltaMs / 1000);
    music.play(TITLE);
    this.t += dt;
    this.play(dt);
    this.cursor.alpha = Math.floor(this.t * 4) % 2 === 0 ? 1 : 0.5;
    if (shareSheet.isOpen) return;
    const { step, ok } = readMenu();
    if (step !== 0) {
      this.selected = (this.selected + step + this.items.length) % this.items.length;
      sfx('blip');
      this.paint();
    }
    if (!ok) return;
    sfx('confirm');
    this.go(this.items[this.selected]!);
  }

  private go(item: Item): void {
    switch (item) {
      case 'play':
      case 'fresh':
        // The first time, the story comes before the run.
        if (storage.seenStory()) this.scene.start('Outfit');
        else this.scene.start('Story', { next: 'Outfit' });
        break;
      case 'resume':
        this.scene.start('Ladder');
        break;
      case 'practice':
        this.scene.start('Match', { practice: true });
        break;
      case 'story':
        this.scene.start('Story', { next: 'Title' });
        break;
      case 'tips':
        this.scene.start('Tips');
        break;
      case 'scores':
        this.scene.start('Scores');
        break;
      case 'album':
        this.scene.start('Album');
        break;
      case 'share':
        shareSheet.open({ picture: paintKeyArt, text: `${STR.name}. ${STR.share.game} ${GAME_URL}`, fileName: 'adorninho-beach-tennis' });
        break;
    }
  }

  private play(dt: number): void {
    for (this.rest += dt; this.rest >= STEP; this.rest -= STEP) this.match.step(STEP);
    for (const e of this.match.take()) if (e.what === 'land') this.court.sand.puff(e.x, e.d, 10);
    this.tape.clear();
    this.court.update(this.tape.record(this.match), dt, false);
  }

  private paint(): void {
    this.labels.forEach((l, i) => l.setTint(i === this.selected ? INK.yellow : INK.white));
    this.cursor.y = TOP + this.selected * this.line;
  }
}
