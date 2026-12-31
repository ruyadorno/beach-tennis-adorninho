import '@fontsource/fredoka/latin-600.css';
import '@fontsource/lobster/latin-400.css';
import '../styles/frame.css';
import logoUrl from '/assets/frame/logo.png?url';
import { STR } from '../strings';
import { hud } from './hud';
import { computeLayout, isSidewaysPhone } from './layout';

/** What is engraved on the two buttons: a ball going softly over, and a ball at full speed. */
const MARKS = {
  touch: '<circle cx="-34" cy="16" r="13"/><path d="M-12 4 Q14 -30 44 -4 M24 -10 L46 -2 L48 -26"/>',
  power: '<path d="M-52 -14 H-22 M-58 6 H-24 M-52 26 H-22"/><circle cx="20" cy="6" r="25"/><path d="M8 -14 Q26 6 10 27"/>',
} as const;

const ICONS = {
  sound:
    '<path d="M9 15h8l11-9v28l-11-9H9z" fill="currentColor"/><path d="M33 12a11 11 0 0 1 0 16M38 6a19 19 0 0 1 0 28" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" class="waves"/><path d="M33 13l13 14M46 13L33 27" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" class="mute"/>',
  pause: '<rect x="15" y="6" width="9" height="28" rx="3" fill="currentColor"/><rect x="30" y="6" width="9" height="28" rx="3" fill="currentColor"/>',
  play: '<path d="M18 6l22 14-22 14z" fill="currentColor" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>',
  options:
    '<g fill="currentColor"><rect x="9" y="7.5" width="36" height="3.4" rx="1.7"/><circle cx="34" cy="9.2" r="5.4"/><rect x="9" y="18.3" width="36" height="3.4" rx="1.7"/><circle cx="19" cy="20" r="5.4"/><rect x="9" y="29.1" width="36" height="3.4" rx="1.7"/><circle cx="30" cy="30.8" r="5.4"/></g>',
} as const;

function icon(name: keyof typeof ICONS): string {
  return `<svg viewBox="0 0 54 40" aria-hidden="true">${ICONS[name]}</svg>`;
}

export interface Frame {
  /** The whole frame: leather, displays, view and buttons. */
  root: HTMLElement;
  /** Screen pixels to one design pixel, as the frame is laid out now. */
  unit(): number;
  view: HTMLElement;
  actions: HTMLElement;
  /** The blue joystick, at the left of the row. */
  stick: HTMLElement;
  sound: HTMLButtonElement;
  pause: HTMLButtonElement;
  options: HTMLButtonElement;
  setSoundIcon(on: boolean): void;
  setPauseIcon(paused: boolean): void;
}

/** Fills in the static frame from index.html and keeps it laid out for the window. */
export function setupFrame(): Frame {
  const $ = <T extends Element>(sel: string): T => document.querySelector(sel) as T;
  const frame = $<HTMLElement>('#frame');

  // index.html is written in English: the page says which language it turned out to speak.
  document.documentElement.lang = STR.html;
  document.title = STR.name;

  $<HTMLImageElement>('#logo').src = logoUrl;
  for (const key of ['score', 'match', 'games', 'points'] as const) {
    $<HTMLElement>(`#d-${key} .legend`).textContent = STR.hud[key];
  }
  hud.attach(document);

  for (const b of frame.querySelectorAll<HTMLElement>('[data-intent]')) {
    const intent = b.dataset.intent as keyof typeof MARKS;
    b.setAttribute('aria-label', STR.buttons[intent]);
    b.innerHTML =
      '<span class="ring"></span><span class="plunger"></span>' +
      `<svg class="arrow" viewBox="-70 -55 140 110" aria-hidden="true"><g class="lo">${MARKS[intent]}</g><g class="hi">${MARKS[intent]}</g></svg>`;
  }
  const stick = $<HTMLElement>('#stick');
  stick.setAttribute('aria-label', STR.buttons.stick);
  const way = (turn: number): string => `<path transform="rotate(${turn})" d="M-9 -40 L0 -49 L9 -40"/>`;
  stick.innerHTML = `<span class="ring"></span><span class="well"></span><svg class="ways" viewBox="-60 -60 120 120" aria-hidden="true">${[0, 90, 180, 270].map(way).join('')}</svg><span class="shaft"></span><span class="knob"></span>`;

  const sound = $<HTMLButtonElement>('#b-sound');
  const pause = $<HTMLButtonElement>('#b-pause');
  const options = $<HTMLButtonElement>('#b-options');
  sound.setAttribute('aria-label', STR.buttons.sound);
  pause.setAttribute('aria-label', STR.buttons.pause);
  options.setAttribute('aria-label', STR.buttons.options);
  options.innerHTML = icon('options');

  const setSoundIcon = (on: boolean): void => {
    sound.innerHTML = icon('sound');
    sound.classList.toggle('off', !on);
    (sound.querySelector('.waves') as SVGElement).style.display = on ? '' : 'none';
    (sound.querySelector('.mute') as SVGElement).style.display = on ? 'none' : '';
    sound.setAttribute('aria-pressed', String(!on));
  };
  const setPauseIcon = (paused: boolean): void => {
    pause.innerHTML = icon(paused ? 'play' : 'pause');
    pause.setAttribute('aria-pressed', String(paused));
  };
  setSoundIcon(true);
  setPauseIcon(false);

  const rotate = $<HTMLElement>('#rotate');
  rotate.textContent = STR.rotate;

  const stitches = Array.from(frame.querySelectorAll<SVGRectElement>('#stitches rect'));
  const probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;top:0;left:0;width:0;visibility:hidden;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)';
  document.body.appendChild(probe);

  let unit = 1;
  const layout = (): void => {
    const vv = window.visualViewport;
    const w = vv ? vv.width : window.innerWidth;
    const h = vv ? vv.height : window.innerHeight;
    const cs = getComputedStyle(probe);
    const safeTop = parseFloat(cs.paddingTop) || 0;
    const safeBottom = parseFloat(cs.paddingBottom) || 0;
    const l = computeLayout(w, h, window.devicePixelRatio || 1, safeTop, safeBottom);
    unit = l.u;
    frame.style.setProperty('--u', `${l.u}px`);
    frame.style.setProperty('--view', `${l.view}px`);
    frame.classList.toggle('wide', l.mode === 'wide');
    frame.classList.toggle('stack', l.mode === 'stack');
    frame.classList.toggle('compact', l.compact);
    rotate.hidden = !isSidewaysPhone(w, h, window.matchMedia('(pointer: coarse)').matches);

    // Stitches follow the window edge, inside the safe areas.
    const inset = 24 * l.u;
    const top = inset + Math.max(0, safeTop - 30 * l.u);
    for (const r of stitches) {
      r.setAttribute('x', String(inset));
      r.setAttribute('y', String(top));
      r.setAttribute('width', String(Math.max(0, w - inset * 2)));
      r.setAttribute('height', String(Math.max(0, h - top - inset)));
      r.setAttribute('rx', String(64 * l.u));
    }
  };
  layout();
  window.addEventListener('resize', layout);
  window.visualViewport?.addEventListener('resize', layout);
  window.addEventListener('orientationchange', layout);

  // No scrolling, zooming or long-press menu while playing.
  document.addEventListener('gesturestart', (e) => e.preventDefault());
  document.addEventListener('contextmenu', (e) => e.preventDefault());
  document.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
  document.addEventListener('dblclick', (e) => e.preventDefault());

  return { root: frame, unit: () => unit, view: $<HTMLElement>('#view'), actions: $<HTMLElement>('#actions'), stick, sound, pause, options, setSoundIcon, setPauseIcon };
}
