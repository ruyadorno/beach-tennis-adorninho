import Phaser from 'phaser';
import { music } from '../audio/music';
import { sfx } from '../audio/sfx';
import { TITLE } from '../audio/songs';
import { GAME_URL, VIEW } from '../config';
import { fill } from '../game/share';
import { type Album, STICKERS, STICKER_COLUMNS, STICKER_SIDE, countStickers, isSecret } from '../game/stickers';
import { freshMenu, readPick } from '../input/menu';
import { storage } from '../storage';
import { STR } from '../strings';
import { paintAlbumCard, paintStickerCard } from '../ui/postcard';
import { shareSheet } from '../ui/share';
import { fitCamera } from '../view';
import { Backing } from '../views/backing';
import { INK } from '../views/ui';

const LEFT = 19;
const TOP = 19;
const STEP = STICKER_SIDE + 3;
const ROWS = Math.ceil(STICKERS.length / STICKER_COLUMNS);

/**
 * The sticker album: every sticker of the game on one page. One that is not earned yet is a dark
 * outline, and a secret one a question mark. Green shows the sticker, to share it. Under them is
 * the word that shares the whole page.
 */
export class AlbumScene extends Phaser.Scene {
  private back!: Backing;
  private album: Album = {};
  /** The row past the last one is the word under the page. */
  private at = { row: 0, col: 0 };
  private frame!: Phaser.GameObjects.Rectangle;
  private name!: Phaser.GameObjects.BitmapText;
  private how!: Phaser.GameObjects.BitmapText;
  private share!: Phaser.GameObjects.BitmapText;

  constructor() {
    super('Album');
  }

  create(): void {
    fitCamera(this).setBackgroundColor('#120e16');
    this.album = storage.album();
    this.at = { row: 0, col: 0 };
    this.back = new Backing(this, `${STR.album.title} ${countStickers(this.album)}/${STICKERS.length}`, 0.86);
    const { ui } = this.back;
    STICKERS.forEach((s, i) => {
      const x = LEFT + (i % STICKER_COLUMNS) * STEP;
      const y = TOP + Math.floor(i / STICKER_COLUMNS) * STEP;
      if (this.album[s.id] !== undefined) ui.add(this.add.image(x, y, 'stickers', i).setOrigin(0, 0));
      else if (isSecret(s.id)) {
        ui.add(this.add.rectangle(x + 1, y + 1, STICKER_SIDE - 2, STICKER_SIDE - 2, 0x1c1440).setOrigin(0, 0).setStrokeStyle(1, 0x4a3a98));
        ui.text(x + STICKER_SIDE / 2, y + 15, '?', 0x6a5ab8);
      } else {
        // Not earned yet: the sticker's place in the album, with its picture as a shadow.
        ui.add(this.add.image(x, y, 'stickers', i).setOrigin(0, 0).setTint(0x2a2058).setTintMode(Phaser.TintModes.FILL).setAlpha(0.9));
        ui.add(this.add.image(x, y, 'stickers', i).setOrigin(0, 0).setAlpha(0.14));
      }
    });
    this.frame = ui.add(this.add.rectangle(0, 0, STICKER_SIDE + 2, STICKER_SIDE + 2).setOrigin(0, 0).setStrokeStyle(1, INK.yellow), ui.depth + 1);
    const under = TOP + ROWS * STEP;
    this.name = ui.text(VIEW / 2, under + 2, '', INK.white);
    this.how = ui.text(VIEW / 2, under + 13, '', INK.dim, 'tiny');
    this.share = ui.text(VIEW / 2, 212, STR.album.share, INK.white);
    ui.legend([
      { intents: ['stick'], text: STR.album.choose },
      { intents: ['power'], text: STR.album.see },
      { intents: ['touch'], text: STR.album.back },
    ]);
    this.paint();
    freshMenu();
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => shareSheet.close());
  }

  private get index(): number {
    return this.at.row * STICKER_COLUMNS + this.at.col;
  }

  override update(time: number, deltaMs: number): void {
    music.play(TITLE);
    this.back.update(Math.min(0.05, deltaMs / 1000));
    this.frame.setAlpha(Math.floor(time / 240) % 2 === 0 ? 1 : 0.45);
    if (shareSheet.isOpen) return;
    const { dx, dy, go, back } = readPick();
    if (dx || dy) {
      this.at.row = (this.at.row + dy + ROWS + 1) % (ROWS + 1);
      if (this.at.row < ROWS) this.at.col = (this.at.col + dx + STICKER_COLUMNS) % STICKER_COLUMNS;
      sfx('blip');
      this.paint();
    }
    if (back) {
      sfx('confirm');
      this.scene.start('Title');
    } else if (go) this.see();
  }

  private paint(): void {
    const s = STICKERS[this.index];
    const on = this.at.row < ROWS && s !== undefined;
    this.frame.setVisible(on);
    this.share.setTint(on ? INK.white : INK.yellow);
    let [name, how] = ['', ''];
    if (on) {
      this.frame.setPosition(LEFT + this.at.col * STEP - 1, TOP + this.at.row * STEP - 1);
      const earned = this.album[s.id] !== undefined;
      const hidden = !earned && isSecret(s.id);
      name = hidden ? STR.album.secret : STR.stickers[s.id].name.toUpperCase();
      how = (hidden ? STR.album.secretHow : STR.stickers[s.id].how).toUpperCase();
      this.name.setTint(earned ? INK.yellow : INK.white);
    }
    for (const [label, words] of [[this.name, name], [this.how, how]] as const) label.setText(words).x = Math.round((VIEW - label.width) / 2);
  }

  private see(): void {
    const count = countStickers(this.album);
    if (this.at.row >= ROWS) {
      sfx('confirm');
      shareSheet.open({
        picture: () => paintAlbumCard(STICKERS.map((s) => this.album[s.id] !== undefined)),
        text: `${fill(STR.share.album, { count, total: STICKERS.length })} ${STR.share.play} ${GAME_URL}`,
        fileName: 'adorninho-album',
      });
      return;
    }
    const s = STICKERS[this.index]!;
    // A sticker that is not in the album yet has nothing to show.
    if (this.album[s.id] === undefined) return sfx('block');
    sfx('confirm');
    const words = STR.stickers[s.id];
    shareSheet.open({
      // A secret sticker keeps its secret when it is shown to somebody else.
      picture: () => paintStickerCard({ index: this.index, name: words.name, how: isSecret(s.id) ? STR.album.secretHow : words.how, count, total: STICKERS.length }),
      text: `${fill(STR.share.sticker, { name: words.name, count, total: STICKERS.length })} ${STR.share.play} ${GAME_URL}`,
      fileName: `adorninho-sticker-${s.id}`,
    });
  }
}
