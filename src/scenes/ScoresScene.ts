import Phaser from 'phaser';
import { music } from '../audio/music';
import { sfx } from '../audio/sfx';
import { TITLE } from '../audio/songs';
import { VIEW } from '../config';
import { LAST } from '../game/run';
import { BOARD_SHOWN, type ScoreEntry } from '../game/leaderboard';
import { fill, points } from '../game/share';
import { freshMenu, readPick } from '../input/menu';
import { storage } from '../storage';
import { STR } from '../strings';
import { shareSheet } from '../ui/share';
import { fitCamera } from '../view';
import { Backing } from '../views/backing';
import { INK } from '../views/ui';
import { runCard } from './InitialsScene';

export interface ScoresData {
  rank?: number;
  /** The run that just ended, when the board is shown after one. */
  entry?: ScoreEntry;
}

/** The ten best runs on this device: who, how many points and how far up. */
export class ScoresScene extends Phaser.Scene {
  private back!: Backing;
  private mine: Phaser.GameObjects.BitmapText[] = [];
  private entry?: ScoreEntry;

  constructor() {
    super('Scores');
  }

  create(data: ScoresData): void {
    fitCamera(this).setBackgroundColor('#120e16');
    this.back = new Backing(this, STR.scores.title);
    const { ui } = this.back;
    this.mine = [];
    this.entry = data.entry;

    // A friend's dare stands over the board until a run beats it.
    const dare = storage.dare();
    if (dare) {
      const beaten = this.entry !== undefined && this.entry.score > dare.score;
      if (beaten) storage.saveDare(undefined);
      ui.text(VIEW / 2, 20, beaten ? fill(STR.scores.beaten, { name: dare.name }) : fill(STR.scores.dare, { name: dare.name, score: points(dare.score) }), beaten ? INK.yellow : INK.pink, 'tiny');
    }

    const row = (y: number, rank: number, e: ScoreEntry, highlight: boolean): void => {
      const tint = highlight ? INK.yellow : rank <= 3 ? INK.white : INK.dim;
      const cells = [ui.text(30, y, String(rank), tint, 'arcade', 1), ui.text(38, y, e.name, tint, 'arcade', 0), ui.text(72, y, String(e.score).padStart(6, '0'), tint, 'arcade', 0), ui.text(162, y + 1, STR.scores.reached[e.reached]!, tint, 'tiny', 0)];
      ui.add(this.add.image(144, y + 3, 'badges', Math.min(LAST - 1, e.reached)));
      if (highlight) this.mine.push(...cells);
    };
    const board = storage.board();
    if (board.length === 0) ui.text(VIEW / 2, 100, STR.scores.empty, INK.dim, STR.scores.empty.length > 26 ? 'tiny' : 'arcade');
    const rows = data.rank !== undefined && data.rank > BOARD_SHOWN ? 17 : 18;
    board.slice(0, BOARD_SHOWN).forEach((e, i) => row(34 + i * rows, i + 1, e, data.rank === i + 1));
    if (this.entry && data.rank !== undefined && data.rank > BOARD_SHOWN) row(34 + BOARD_SHOWN * rows + 4, data.rank, this.entry, true);
    ui.legend(this.entry ? [{ intents: ['power'], text: STR.scores.share }, { intents: ['touch'], text: STR.scores.back }] : [{ intents: ['touch', 'power'], text: STR.scores.back }]);
    freshMenu();
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => shareSheet.close());
  }

  override update(time: number, deltaMs: number): void {
    music.play(TITLE);
    this.back.update(Math.min(0.05, deltaMs / 1000));
    for (const t of this.mine) t.alpha = Math.floor(time / 200) % 2 === 0 ? 1 : 0.55;
    if (shareSheet.isOpen) return;
    const { go, back } = readPick();
    if (go && this.entry) {
      sfx('confirm');
      shareSheet.open(runCard(this.entry));
    } else if (go || back) {
      sfx('confirm');
      this.scene.start('Title');
    }
  }
}
