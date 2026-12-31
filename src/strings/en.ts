/**
 * Every piece of interface text, in English. Each other language is a second copy of this object
 * with the same keys (src/strings/pt.ts, src/strings/fr.ts), and src/strings.ts picks the one the browser asks for.
 */
export const EN = {
  name: "Adorninho's Beach Tennis",
  /** The language's own name for itself, which is how the menu lists it in every language. */
  language: 'ENGLISH',
  html: 'en',
  hud: { score: 'SCORE', match: 'MATCH', games: 'GAMES', points: 'POINTS' },
  buttons: { stick: 'Joystick: run, and aim while a button is held', touch: 'Touch: drop, or lob when held', power: 'Power: volley, smash and serve', sound: 'Sound', pause: 'Pause', options: 'Options' },
  rotate: 'Turn your phone upright to play',
  title: { play: 'PLAY', controls: 'CONTROLS', choose: 'CHOOSE', ok: 'OK', poc: 'PROOF OF CONCEPT' },
  /** A line to a move. */
  how: {
    buttons: 'THE CONSOLE',
    keys: 'KEYBOARD OR GAMEPAD',
    run: 'JOYSTICK: RUN, AND AIM THE SHOT',
    touch: 'TOUCH: A SHORT DROP',
    lob: 'HELD UNTIL IT IS HIT: A LOB',
    power: 'POWER: A FIRM VOLLEY',
    smash: 'ON A HIGH BALL: A SMASH',
    dive: 'EITHER, NEARLY OUT OF REACH: DIVE',
    serve: 'SERVE: HOLD, AIM AND LET GO',
    arrows: 'ARROWS',
    move: 'RUN AND AIM',
    likeTouch: 'THE SAME AS YELLOW',
    likePower: 'THE SAME AS GREEN',
    rings: 'THE RING ON THE SAND',
    mine: 'YOURS. STAND ON IT',
    high: 'YOURS, AND HIGH: SMASH',
    mate: "YOUR PARTNER'S",
    out: 'GOING OUT. LET IT GO',
    when: 'PRESS AS THE RING CLOSES',
    bounce: 'THE BALL NEVER BOUNCES',
    go: 'GO ON',
  },
  call: 'LEAVE IT!',
  timing: { best: 'PERFECT', early: 'EARLY', late: 'LATE' },
  match: {
    serve: 'YOUR SERVE',
    hold: 'HOLD, AIM, LET GO',
    deciding: 'DECIDING POINT',
    winner: 'POINT!',
    ace: 'ACE!',
    out: 'OUT!',
    net: 'NET!',
    fault: 'FAULT!',
    theirs: 'THEIR POINT',
    game: 'GAME!',
    theirGame: 'THEIR GAME',
  },
  over: { won: 'MATCH WON', lost: 'MATCH LOST', rally: 'LONGEST RALLY', score: 'SCORE', again: 'PLAY AGAIN', title: 'TITLE' },
  pause: { title: 'PAUSED', resume: 'RESUME', sound: 'SOUND', music: 'MUSIC', on: 'ON', off: 'OFF', restart: 'RESTART', quit: 'QUIT', language: 'LANGUAGE', back: 'BACK' },
};
export type Words = typeof EN;
