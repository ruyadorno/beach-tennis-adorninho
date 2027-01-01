/** App-wide switches the frame buttons flip and the scenes read. */
type Listener = () => void;

export type Command = 'restart' | 'quit';

class AppState {
  paused = false;
  soundOn = true;
  musicOn = true;
  /** True while a match is up, and so can be started again. */
  inMatch: () => boolean = () => false;
  inPractice: () => boolean = () => false;
  private readonly listeners = new Set<Listener>();
  private readonly commandListeners = new Set<(c: Command) => void>();

  setMusic(v: boolean): void {
    if (this.musicOn === v) return;
    this.musicOn = v;
    this.emit();
  }

  /** Something the pause menu asks the game to do. */
  command(c: Command): void {
    for (const l of this.commandListeners) l(c);
  }

  onCommand(l: (c: Command) => void): void {
    this.commandListeners.add(l);
  }

  setPaused(v: boolean): void {
    if (this.paused === v) return;
    this.paused = v;
    this.emit();
  }

  setSound(v: boolean): void {
    if (this.soundOn === v) return;
    this.soundOn = v;
    this.emit();
  }

  onChange(l: Listener): () => void {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  }

  private emit(): void {
    for (const l of this.listeners) l();
  }
}

export const app = new AppState();

/** `?debug` in the address hands the game to the console and to scripts, and `?debug=numbers` writes what the ball does. */
const params = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
export const DEBUG = params.has('debug');
