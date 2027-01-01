/**
 * The game as an app: it goes on the home screen and opens with no browser around it and no
 * network. Where the browser offers to install, the offer is kept for a button of ours; on an
 * iPhone there is no such thing, and the menu says how it is done by hand.
 */
interface Offer extends Event {
  prompt(): Promise<unknown>;
}

let offer: Offer | undefined;
const listeners = new Set<() => void>();
const tell = (): void => listeners.forEach((l) => l());

/** Already opened from the home screen. */
const installed = (): boolean => window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
const apple = (): boolean => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
/** Inside another page, as on a claude.ai artifact, there is nothing to install. */
const framed = window.top !== window;

export const install = {
  /** How it can be installed here: with a press, by hand, or not at all. */
  get way(): 'press' | 'hand' | undefined {
    if (framed || installed()) return undefined;
    return offer ? 'press' : apple() ? 'hand' : undefined;
  },
  /** Has to be called from inside a press. */
  ask(): void {
    const o = offer;
    offer = undefined;
    void o?.prompt().catch(() => undefined);
    tell();
  },
  onChange(l: () => void): void {
    listeners.add(l);
  },
};

export function setupInstall(): void {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    offer = e as Offer;
    tell();
  });
  window.addEventListener('appinstalled', () => {
    offer = undefined;
    tell();
  });
  if (import.meta.env.PROD && !framed && 'serviceWorker' in navigator) {
    // After the game has loaded, so that keeping it for later does not slow its first start.
    window.addEventListener('load', () => void navigator.serviceWorker.register('./sw.js').catch(() => undefined));
  }
}
