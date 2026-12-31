// Puts 240x240 mock screens inside the soccer game's console, whose joystick and two buttons this game keeps, served by that game's dev server:
//   node tools/art/console.cjs http://localhost:5198/ DIR name=score,match,games,points ...
// and for the animated one, each state of the console in FILE.json as DIR/pad-N.png: { "score": [..], "stick": [x, y], "down": ["green"] }
//   node tools/art/console.cjs http://localhost:5198/ DIR --states FILE.json
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const [, , url, dir, ...jobs] = process.argv;
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 540, height: 900 }, deviceScaleFactor: 1 });
  await p.goto(url + '?lang=en');
  await p.waitForTimeout(2500);
  await p.addStyleTag({ content: '*{transition:none!important}' });
  await p.evaluate(async () => {
    const view = document.querySelector('#view');
    for (const c of Array.from(view.children)) c.style.display = 'none';
    const img = document.createElement('img');
    img.id = 'mock';
    img.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated;display:block';
    view.appendChild(img);
    const { hud } = await import('/src/ui/hud.ts');
    const { SevenSeg } = await import('/src/ui/sevenseg.ts');
    hud.render = () => {};
    window.mock = {};
    for (const [id, name, n] of [['score', 'SCORE', 6], ['period', 'MATCH', 1], ['goals', 'GAMES', 3], ['time', 'POINTS', 5]]) {
      document.querySelector(`#d-${id} .legend`).textContent = name;
      const seg = document.querySelector(`#d-${id} .seg`);
      seg.replaceChildren();
      window.mock[id] = new SevenSeg(seg, n);
    }
    // points take five digits, and a match one
    document.querySelector('#hud').style.gridTemplateColumns = 'calc(232 * var(--u)) calc(292 * var(--u)) calc(392 * var(--u))';
    // The mark on the green button is a ball at full speed: this one has a seam and not a patch.
    for (const m of document.querySelectorAll('.act.green .arrow path')) if (m.getAttribute('d').endsWith('Z')) m.setAttribute('d', 'M8 -14 Q26 6 10 27');
  });
  const put = (v) => p.evaluate((v) => {
    ['score', 'period', 'goals', 'time'].forEach((k, i) => window.mock[k].set(v.score[i]));
    if (v.src !== undefined) document.querySelector('#mock').src = v.src;
    const s = document.querySelector('#stick');
    const [x, y] = v.stick || [0, 0];
    s.style.setProperty('--jx', x); s.style.setProperty('--jy', y);
    s.classList.toggle('down', !!(x || y));
    for (const c of ['yellow', 'green']) document.querySelector('.act.' + c).classList.toggle('down', (v.down || []).includes(c));
  }, v);
  if (jobs[0] === '--states') {
    const states = JSON.parse(fs.readFileSync(jobs[1], 'utf8'));
    const box = await p.evaluate(() => { const r = document.querySelector('#view').getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; });
    fs.writeFileSync(path.join(dir, 'pad.json'), JSON.stringify(box));
    for (let i = 0; i < states.length; i++) { await put(states[i]); await p.waitForTimeout(40); await p.screenshot({ path: path.join(dir, `pad-${i}.png`) }); }
  } else for (const job of jobs) {
    const [name, vals] = job.split('=');
    await put({ score: vals.split(','), src: 'data:image/png;base64,' + fs.readFileSync(path.join(dir, `screen-${name}.png`)).toString('base64') });
    await p.waitForTimeout(120);
    await p.screenshot({ path: path.join(dir, `console-${name}.png`) });
  }
  await b.close();
})();
