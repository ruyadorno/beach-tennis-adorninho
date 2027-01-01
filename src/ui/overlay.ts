import '@fontsource/press-start-2p/latin-400.css';
import { app } from '../app';
import { LANGS } from '../game/lang';
import { install } from './install';
import { LANG, STR, WORDS, switchLang } from '../strings';

/**
 * The pause menu, laid over the play view. The pause and options buttons on the
 * frame both open it; it is plain HTML so it works while the game itself is frozen.
 *
 * LANGUAGE opens the list of languages, each under its own name. Choosing another one opens the
 * page again in it (`switchLang`).
 */
export function setupOverlay(view: HTMLElement): void {
  const root = document.createElement('div');
  root.id = 'overlay';
  root.hidden = true;

  const page = (heading: string): HTMLElement => {
    const panel = document.createElement('div');
    panel.className = 'menu';
    const title = document.createElement('h2');
    title.textContent = heading;
    panel.append(title);
    root.append(panel);
    return panel;
  };
  const button = (panel: HTMLElement, text: string, onClick: () => void): HTMLButtonElement => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = text;
    b.addEventListener('click', onClick);
    panel.append(b);
    return b;
  };

  let choosing = false;
  const show = (languages: boolean): void => {
    choosing = languages;
    render();
  };
  const go = (c: 'restart' | 'quit'): void => {
    app.setPaused(false);
    app.command(c);
  };

  const menu = page(STR.pause.title);
  button(menu, STR.pause.resume, () => app.setPaused(false));
  const sound = button(menu, '', () => app.setSound(!app.soundOn));
  const tunes = button(menu, '', () => app.setMusic(!app.musicOn));
  const restart = button(menu, STR.pause.restart, () => go('restart'));
  // Where the browser cannot be asked, the button says how it is done by hand.
  let told = false;
  const add = button(menu, STR.pause.install, () => {
    if (install.way === 'press') install.ask();
    else {
      told = true;
      render();
    }
  });
  const quit = button(menu, STR.pause.quit, () => go('quit'));
  button(menu, `${STR.pause.language}: ${STR.language}`, () => show(true));

  const languages = page(STR.pause.language);
  for (const lang of LANGS) {
    const b = button(languages, WORDS[lang].language, () => (lang === LANG ? show(false) : switchLang(lang)));
    b.lang = WORDS[lang].html;
    if (lang === LANG) b.setAttribute('aria-current', 'true');
  }
  button(languages, STR.pause.back, () => show(false));

  view.append(root);

  const render = (): void => {
    root.hidden = !app.paused;
    if (!app.paused) choosing = told = false;
    add.hidden = install.way === undefined || app.inMatch();
    add.textContent = told ? STR.pause.byHand : STR.pause.install;
    add.classList.toggle('told', told);
    menu.hidden = choosing;
    languages.hidden = !choosing;
    quit.hidden = !app.inMatch();
    // A match of a run has no second start: one lost is the end of it.
    restart.hidden = !app.inMatch() || !app.inPractice();
    const onOff = (on: boolean): string => (on ? STR.pause.on : STR.pause.off);
    sound.textContent = `${STR.pause.sound}: ${onOff(app.soundOn)}`;
    tunes.textContent = `${STR.pause.music}: ${onOff(app.musicOn)}`;
  };
  app.onChange(render);
  install.onChange(render);
  render();
}
