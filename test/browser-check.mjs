// © 2026 Luca Barbieri (https://github.com/lucabrbi). SPDX-License-Identifier: CPAL-1.0. Keep this credit visible wherever this is used.
// Opens the built file offline in a real Chrome, checks saving, printing, narrow screens and the keyboard path.
// Usage: node test/browser-check.mjs [output folder] [part ...]   (needs Google Chrome; set CHROME to use another path)
// Parts: story, starter, keyboard, saving, search, compare, pack, relief, flat, access, print-draft, print-full, widths. "access" needs AXE=/path/to/axe.min.js. Each starts its own Chrome, so parts can run side by side.
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os'; import { join } from 'node:path';
import assert from 'node:assert/strict';
const root = new URL('..', import.meta.url), url = new URL('flood-review-desk.html', root).href;
const parts = process.argv.slice(3), wants = p => !parts.length || parts.includes(p);
const out = process.argv[2] || join(tmpdir(), 'flood-desk-check'); mkdirSync(out, { recursive: true });
const profile = mkdtempSync(join(tmpdir(), 'flood-chrome-'));
const chrome = spawn(process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', ...(parts.includes('flat') ? ['--disable-3d-apis'] : ['--enable-unsafe-swiftshader']), 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const ws = await new Promise((ok, no) => { let b = ''; chrome.stderr.on('data', d => { b += d; const m = /ws:\/\/\S+/.exec(b); if (m) ok(m[0]); }); setTimeout(() => no(new Error('Chrome did not start')), 20000); });
const page = (await (await fetch(`http://${new URL(ws).host}/json/list`)).json()).find(t => t.type === 'page');
const sock = new WebSocket(page.webSocketDebuggerUrl); await new Promise(r => { sock.onopen = r; });
let n = 0; const wait = new Map(), problems = [];
sock.onmessage = e => { const m = JSON.parse(e.data); if (m.id) { const [ok, no] = wait.get(m.id); m.error ? no(new Error(m.error.message)) : ok(m.result); }
  if (m.method === 'Runtime.exceptionThrown') problems.push(m.params.exceptionDetails.exception?.description);
  if (m.method === 'Network.requestWillBeSent' && !/^(file|data|blob):/.test(m.params.request.url)) problems.push('network request: ' + m.params.request.url); };
const send = (method, params = {}) => new Promise((ok, no) => { wait.set(++n, [ok, no]); sock.send(JSON.stringify({ id: n, method, params })); });
const js = async x => { const r = await send('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description); return r.result.value; };
const nap = ms => new Promise(r => setTimeout(r, ms));
const open = async h => { await send('Page.navigate', { url: 'about:blank' }); await send('Page.navigate', { url: url + h });
  for (let i = 0; i < 100; i++) { await nap(25); if (await js(`document.readyState === 'complete' && !!document.querySelector('main h1')`).catch(() => false)) return; } throw new Error('Page did not open: ' + h); };
const size = (width, height, mobile = false) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile });
const shot = async f => writeFileSync(join(out, f), Buffer.from((await send('Page.captureScreenshot')).data, 'base64'));
const key = async (k, code, text) => { for (const type of ['keyDown', 'keyUp']) await send('Input.dispatchKeyEvent', { type, key: k, code: k, windowsVirtualKeyCode: code, ...(type === 'keyDown' && text ? { text } : {}) }); await nap(40); };
const check = async (part, name, f) => { if (part && !wants(part)) return; await f(); console.log('ok   ' + name); };
try {
  await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable');
  await send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await size(1440, 900); await open('#/');
  await check('', 'opens offline with every record for both boroughs', async () => { for (const [h, n] of [['#/WCC', 14], ['#/', 21]]) { await open(h); assert.equal(await js(`document.querySelectorAll('.row').length`), n); } });
  await check('keyboard', 'keyboard alone reaches a record, a passage and the brief', async () => {
    const focus = async (test, max = 60) => { for (let i = 0; i < max; i++) { await key('Tab', 9); if (await js(`document.activeElement.matches(${JSON.stringify(test)})`)) return; } throw new Error('Tab never reached ' + test); };
    await focus('.row[href="#/RBKC-01"]'); await key('Enter', 13, '\r'); await nap(200); assert.equal(await js('location.hash'), '#/RBKC-01');
    assert.equal(await js('document.activeElement.tagName'), 'H1');
    await focus('[data-claim="AR25-three"]'); await key('Enter', 13, '\r'); assert.match(await js(`document.querySelector('#passage').innerText`), /three occasions/);
    await focus('#question'); await focus('a[href$="/brief"]'); await key('Enter', 13, '\r'); await nap(200); assert.equal(await js('location.hash'), '#/RBKC-01/brief');
  });
  await check('relief', 'the relief draws, reads ground height and turns', async () => {
    await open('#/'); await nap(400); assert.equal(await js(`document.querySelector('#above').hidden`), false);
    assert.ok(await js(`[...document.querySelectorAll('.tag')].filter(t=>t.style.visibility==='visible').length`) >= 2, 'street labels should show'); await js(`document.querySelector('#columns').click()`); await nap(1500);
    assert.equal(await js(`[...document.querySelectorAll('.tag')].filter(t=>t.style.visibility==='visible').length`), 0, 'labels go when the columns go');
    const at = async (x, y) => { await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y }); await nap(60); return js(`document.querySelector('#reading').textContent`); };
    await js(`document.querySelector('#above').click()`); await nap(300);
    const read = []; for (const [x, y] of [[684, 324], [740, 503], [980, 700]]) read.push(await at(x, y));
    const m = read.map(t => /^Ground (-?\d+) m above sea level at (51\.\d+)° N, (0\.\d+)° W$/.exec(t)).filter(Boolean); assert.ok(m.length >= 2, read.join(' | '));
    assert.ok(Number(m[0][2]) > Number(m.at(-1)[2]), 'further down the screen should be further south'); await shot('relief-above.png');
    await open('#/WCC'); await nap(400); const [x, y] = await js(`(()=>{const t=[...document.querySelectorAll('.tag')].find(t=>/Kilburn/.test(t.textContent)).getBoundingClientRect();return[t.left+t.width/2,t.bottom+45]})()`);
    assert.match(await at(x, y), /^Kilburn Park Road: 56 properties reported flooded$/);
  });
  await check('story', 'the story moves with the scroll, and every figure in it is in the evidence', async () => {
    await open('#/story'); assert.equal(await js(`document.querySelectorAll('.beat').length`), 7); assert.equal(await js(`document.querySelector('.play')`), null, 'no autoplay button when less motion is asked for');
    const ink = () => js(`(()=>{const c=document.querySelector('.ink'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i]>100)n++;return n})()`), seen = [];
    for (let i = 0; i < 7; i++) { await js(`(()=>{const b=document.querySelectorAll('.beat')[${i}].getBoundingClientRect();scrollTo(0,b.top+scrollY+b.height*.5-innerHeight*.62)})()`); await nap(250); seen.push(await ink()); await shot(`story-${i}.png`); }
    for (const i of [1, 2, 3, 4, 5]) assert.ok(seen[i] > 1500, `part ${i + 1} draws its picture: ${seen}`);
    const text = await js(`document.querySelector('.beats').innerText`); for (const t of ['37.4 mm', '16.0 mm', '60.0 mm', '49 streets', 'Camelford Walk', 'At least 340', '785', '21 things', '54 months', 'does not mean nothing was done', 'not a depth of water', 'Luca Barbieri']) assert.ok(text.includes(t), t);
    const links = await js(`[...document.querySelectorAll('.beats a[href^="#/"]')].map(a=>a.getAttribute('href'))`); assert.ok(links.length > 8);
    for (const h of links) { await js(`location.hash=${JSON.stringify(h)}`); await nap(60); assert.ok(await js(`!!document.querySelector('.record,.queue')`), h); }
    await js(`location.hash='#/story'`); await nap(200); await js(`location.hash='#/RBKC'`); await nap(500); assert.ok(await js(`[...document.querySelectorAll('.tag')].filter(t=>t.style.visibility==='visible').length`) >= 2, 'the desk gets its map back');
    // In a narrow window the words sit below the picture. Every chart has to stop above them, however short the window is.
    for (const [w, h, charts] of [[390, 844, 4], [589, 577, 4], [667, 375, 1]]) { await size(w, h); await open('#/story'); let drawn = 0;
      for (const i of [2, 3, 4, 5]) { await js(`(()=>{const b=document.querySelectorAll('.beat')[${i}].getBoundingClientRect();scrollTo(0,b.top+scrollY+b.height*.8-innerHeight)})()`); await nap(250);
        const [low, words, backed] = await js(`(()=>{const c=document.querySelector('.ink'),x=c.width,d=c.getContext('2d').getImageData(0,0,x,c.height).data;let n=d.length-1;while(n>0&&d[n]<100)n-=4;const k=document.querySelectorAll('.card')[${i}];return[n>0?Math.floor(n/4/x)/c.height*innerHeight:0,k.firstElementChild.getBoundingClientRect().top,getComputedStyle(k).backgroundImage.includes('gradient')]})()`);
        if (low) drawn++; assert.ok(low <= words, `${w} by ${h}, part ${i + 1}: the picture ends at ${low} and the words start at ${words}`); assert.ok(backed); } assert.equal(drawn, charts, `${w} by ${h}`); }
    await size(1440, 900);
    // With motion allowed, Play scrolls by itself and any key stops it.
    await send('Emulation.setEmulatedMedia', { features: [] }); await open('#/story'); await js(`document.querySelector('.play').click()`); await nap(1500); const y = await js('scrollY'); assert.ok(y > 100, `played to ${y}`); assert.equal(await js(`document.querySelector('.play').textContent`), 'Pause');
    await key('Shift', 16); await nap(80); const stop = await js('scrollY'); await nap(300); assert.ok(Math.abs(await js('scrollY') - stop) < 3); await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  });
  await check('starter', 'a new borough can be started, is refused while it has gaps, and then works', async () => {
    const { cpSync, readFileSync } = await import('node:fs'), { spawnSync } = await import('node:child_process'), dir = mkdtempSync(join(tmpdir(), 'flood-starter-')), run = (...a) => spawnSync(process.execPath, a, { cwd: dir, encoding: 'utf8' });
    for (const f of ['src', 'data', 'tools', 'build.mjs', 'package.json']) cpSync(new URL(f, root), join(dir, f), { recursive: true });
    assert.equal(run('tools/new-borough.mjs', 'camden', 'Camden', '2021-07-12').status, 1, 'a wrong ID is refused'); assert.equal(run('tools/new-borough.mjs', 'RBKC', 'Kensington', '2021-07-12').status, 1, 'a used ID is refused');
    assert.equal(run('tools/new-borough.mjs', 'TST', 'Testborough', '2024-09-22').status, 0); const early = run('build.mjs'); assert.equal(early.status, 1); assert.match(early.stderr, /TST-01.*still says TODO/);
    const f = join(dir, 'data/testborough.json'), d = JSON.parse(readFileSync(f, 'utf8')), fill = v => typeof v === 'string' ? (v.includes('TODO') ? 'Made up for a test' : v) : Array.isArray(v) ? v.map(fill) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fill(x)])) : v, full = fill(d);
    full.credit = d.credit.replace(/TODO.*/, ''); full.sources.S19.sort = '2025-03'; full.records[0].theme = 'plan'; writeFileSync(f, JSON.stringify(full)); const done = run('build.mjs'); assert.equal(done.status, 0, done.stderr);
    const go = async h => { await send('Page.navigate', { url: 'about:blank' }); await send('Page.navigate', { url: 'file://' + join(dir, 'flood-review-desk.html') + h }); await nap(700); };
    for (const w of [1440, 390]) { await size(w, 900, w < 700); await go('#/TST'); assert.equal(await js(`document.querySelectorAll('.row').length`), 1); assert.equal(await js(`document.querySelector('#model')`), null); assert.ok(await js('document.documentElement.scrollWidth<=innerWidth'), `${w}px`); await shot(`starter-${w}.png`); }
    await size(1440, 900); assert.equal(await js(`[...document.querySelectorAll('[data-area]')].map(a=>a.textContent).join()`), 'The story,Kensington and Chelsea,Westminster,Testborough,Compare');
    await go('#/TST-01/brief'); assert.match(await js(`document.querySelector('.strip .s').textContent`), /September 2024/); await go('#/compare'); assert.equal(await js(`document.querySelectorAll('.compare thead th').length`), 4); await shot('starter-compare.png'); await go('#/TST/pack'); assert.match(await js(`document.querySelector('#fit').textContent`), /2 A4 pages/);
    rmSync(dir, { recursive: true, force: true }); await open('#/');
  });
  await check('search', 'the slash key opens search, and Enter goes to the passage', async () => {
    await open('#/'); await key('/', 191, '/'); assert.equal(await js(`document.querySelector('#find').open && document.activeElement.id`), 'words');
    await send('Input.insertText', { text: 'three occasions' }); await nap(60); assert.match(await js(`document.querySelector('#hits').innerText`), /Flood forecasting/); await shot('search.png');
    await js(`(()=>{const w=document.querySelector('#words');w.value='<img src=x>';w.dispatchEvent(new Event('input',{bubbles:true}))})()`); assert.equal(await js(`document.querySelectorAll('#hits img').length`), 0);
    await js(`(()=>{const w=document.querySelector('#words');w.value='kilburn park';w.dispatchEvent(new Event('input',{bubbles:true}))})()`); assert.match(await js(`document.querySelector('#hits').innerText`), /56 properties/);
    await js(`(()=>{const w=document.querySelector('#words');w.value='three occasions';w.dispatchEvent(new Event('input',{bubbles:true}));w.focus()})()`); await key('Enter', 13, '\r'); await nap(150);
    assert.equal(await js('location.hash'), '#/RBKC-01/AR25-three'); assert.equal(await js(`document.querySelector('#find').open`), false);
  });
  await check('search', 'copying a quote and a brief works, with and without the clipboard permission', async () => {
    for (const blocked of [false, true]) {
      await open('#/RBKC-01/AR25-three'); await js(`window.got=[];${blocked ? `Object.defineProperty(navigator,'clipboard',{value:{writeText:()=>Promise.reject(new Error('no'))}});document.execCommand=c=>{got.push(document.activeElement.value);return true}` : `Object.defineProperty(navigator,'clipboard',{value:{writeText:t=>{got.push(t);return Promise.resolve()}}})`};0`);
      await js(`document.querySelector('[data-copy]').click()`); await nap(80); assert.match(await js('got[0]'), /three occasions over the last 12 months.*Annual Review 2025, February 2025, p\. 8.*#page=8$/);
      await js(`location.hash='#/RBKC-01/brief'`); await nap(80); await js(`document.querySelector('#copytext').click()`); await nap(80); assert.match(await js('got[1]'), /^Flood forecasting[\s\S]+created by Luca Barbieri/); assert.equal(await js(`document.querySelector('#copytext').textContent`), 'Copied');
    }
  });
  await check('search', 'the list can be narrowed to one organisation', async () => {
    await open('#/'); await js(`document.querySelector('[data-lead="Thames Water"]').click()`); assert.ok(await js(`[...document.querySelectorAll('.row')].every(r=>/Thames Water/.test(r.innerText))&&document.querySelectorAll('.row').length`) > 2);
  });
  await check('search', 'the question check gives advice without blocking', async () => {
    await open('#/RBKC-07'); assert.equal(await js(`document.querySelector('#checks').children.length`), 0);
    await js(`{const q=document.querySelector('#question');q.value='Why were 912 homes flooded?';q.dispatchEvent(new Event('input',{bubbles:true}))}`); await nap(650); assert.match(await js(`document.querySelector('#checks').innerText`), /912 is not in this record/);
    await js(`document.querySelector('[data-meeting]').click()`); assert.match(await js(`document.querySelector('#meeting').value`), /^Environment Select Committee, 8 February 2027$/);
    await js(`document.querySelector('#form').requestSubmit()`); assert.equal(await js(`document.querySelectorAll('.versions li').length`), 1); await js('localStorage.clear()');
  });
  await check('compare', 'every outline meets its crosshair and holds some of the text', async () => {
    const all = await js(`Object.values(JSON.parse(document.getElementById('data').textContent)).flatMap(d=>d.records.flatMap(r=>r.claims.filter(c=>c.box).map(c=>r.id+'/'+c.id)))`), bad = [];
    for (const h of all) { await js(`location.hash='#/${h}'`); await nap(15); const r = await js(`(()=>{const m=document.querySelector('.mark').getBoundingClientRect(),x=document.querySelector('.cross-x').getBoundingClientRect(),y=document.querySelector('.cross-y').getBoundingClientRect();return [Math.abs(m.top-x.top),Math.abs(m.left-y.left),document.querySelectorAll('.paper .hit').length]})()`); if (r[0] > 2 || r[1] > 2 || !r[2]) bad.push(h + ' ' + r); }
    assert.equal(all.length, 115); assert.deepEqual(bad, []);
  });
  await check('compare', 'the comparison lists every record once', async () => {
    await open('#/compare'); assert.equal(await js(`new Set([...document.querySelectorAll('.compare td a')].map(a=>a.hash)).size`), 35); assert.equal(await js(`document.querySelectorAll('.compare td a').length`), 35); assert.match(await js(`document.querySelector('.compare').innerText`), /not a ranking/);
  });
  await check('pack', 'a full committee pack prints its contents and one page for each record', async () => {
    for (const [k, n] of [['RBKC', 21], ['WCC', 14]]) { await js('localStorage.clear()'); await open(`#/${k}/pack`); assert.equal(await js(`document.querySelectorAll('#sheets .a4').length`), 6);
      await js(`document.querySelectorAll('#pick input:not(:checked)').forEach(x=>x.click())`); const fit = await js(`document.querySelector('#fit').textContent`);
      assert.ok(await js(`[...document.querySelectorAll('.cover tbody tr')].every(t=>document.querySelectorAll('#sheets .a4')[t.cells[0].textContent-1].querySelector('h1').textContent===t.querySelector('strong').textContent)`), 'contents page numbers must be right');
      const pdf = Buffer.from((await send('Page.printToPDF', { preferCSSPageSize: true, printBackground: false })).data, 'base64'); writeFileSync(join(out, `pack-${k}.pdf`), pdf);
      const total = n + await js(`document.querySelectorAll('.cover').length`); assert.equal((pdf.toString('latin1').match(/\/Type\s*\/Page\b(?!s)/g) || []).length, total, `${k}: ${fit}`); assert.equal(fit, `${total} A4 pages. Each brief fits on one.`);
      assert.equal(await js(`(()=>{const i=[...document.querySelectorAll('[id]')].map(e=>e.id);return i.length-new Set(i).size})()`), 0, 'ids must be unique');
      // The same pack must also fit with the longest question on every record.
      await js(`localStorage.setItem('flood-review-desk.notes',JSON.stringify({version:1,records:Object.fromEntries(Object.values(JSON.parse(document.getElementById('data').textContent)).flatMap(d=>d.records.map(r=>[r.id,{draft:null,versions:[{at:'2026-12-28T10:00:00.000Z',question:'Which organisation confirmed that the warning reached every school in time? '.repeat(9).slice(0,300),note:'',meeting:''}]}])))}))`);
      await open(`#/${k}/pack`); assert.match(await js(`document.querySelector('#fit').textContent`), /Each brief fits on one/, 'longest questions'); await js('localStorage.clear()'); }
  });
  await check('flat', 'without WebGL the flat street map is shown instead', async () => {
    assert.equal(await js(`document.querySelector('#above').hidden`), true); assert.match(await js(`document.querySelector('#reading').textContent`), /not flood extent/);
    assert.ok(await js(`(()=>{const c=document.querySelector('#model canvas'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=0;i<d.length;i+=4)if(d[i]>200)n++;return n})()`) > 5000); await shot('flat.png');
  });
  await check('saving', 'a link can point at one passage', async () => { await open('#/RBKC-07/ADD25-785'); assert.match(await js(`document.querySelector('blockquote').textContent`), /785 properties/); await open('#/'); });
  if (wants('access') && !process.env.AXE) console.log('skip accessibility scan: set AXE to the path of axe.min.js');
  else await check('access', 'axe finds no accessibility problems on any screen', async () => {
    const { readFileSync } = await import('node:fs'), axe = readFileSync(process.env.AXE, 'utf8'), bad = [];
    for (const [w, h] of [[1440, 900], [390, 844]]) for (const p of ['#/', '#/story', '#/WCC', '#/compare', '#/RBKC/pack', '#/RBKC-01', '#/RBKC-07/WEB26-500', '#/WCC-07', '#/RBKC-01/brief']) { await size(w, h); await open(p); await js(axe + ';0');
      const r = await js(`axe.run().then(r=>r.violations.map(v=>v.id+': '+v.nodes.map(n=>n.target.join(' ')).slice(0,4).join(', ')))`); if (r.length) bad.push(`${w} ${p} ${r.join('; ')}`); }
    assert.deepEqual(bad, []);
  });
  await check('saving', 'question, versions and unsaved changes survive a reload', async () => {
    await open('#/RBKC-01');
    const type = q => js(`{const q=document.querySelector('#question');q.value=${JSON.stringify(q)};q.dispatchEvent(new Event('input',{bubbles:true}))}`);
    await type('  '); await js(`document.querySelector('#form').requestSubmit()`);
    assert.match(await js(`document.querySelector('#qerror').textContent`), /Nothing was saved/); assert.equal(await js(`document.querySelectorAll('.versions li').length`), 0);
    await type('First version?'); assert.equal(await js(`document.querySelector('#qerror').textContent`), ''); await js(`document.querySelector('#form').requestSubmit()`);
    await type('Second version <b>?'); await js(`document.querySelector('#form').requestSubmit()`); await type('Unsaved text');
    await open('#/RBKC-01');
    assert.equal(await js(`document.querySelector('#question').value`), 'Unsaved text'); assert.equal(await js(`document.querySelectorAll('.versions li').length`), 2);
    await open('#/RBKC-01/brief'); assert.equal(await js(`document.querySelector('.q p').textContent`), 'Second version <b>?');
    await open('#/RBKC-01'); await js(`document.querySelector('[data-restore="0"]').click()`); assert.equal(await js(`document.querySelectorAll('.versions li').length`), 3);
  });
  for (const full of [false, true]) await check(full ? 'print-full' : 'print-draft', `every brief prints on one A4 page (${full ? 'longest allowed text' : 'draft question'})`, async () => {
    const ids = await js(`Object.values(JSON.parse(document.getElementById('data').textContent)).flatMap(d=>d.records.map(r=>r.id))`), bad = [], spares = [];
    const words = len => 'Which organisation confirmed that the warning reached every school in time? '.repeat(9).slice(0, len);
    for (const id of ids) {
      await js(`localStorage.clear()`);
      if (full) await js(`localStorage.setItem('flood-review-desk.notes', ${JSON.stringify(JSON.stringify({ version: 1, records: { [id]: { draft: null, versions: [{ at: '2026-12-28T10:00:00.000Z', question: words(300), note: words(200), meeting: 'Environment Select Committee, date to be confirmed' }] } } }))})`);
      await open(`#/${id}/brief`);
      const pdf = Buffer.from((await send('Page.printToPDF', { preferCSSPageSize: true, printBackground: false })).data, 'base64');
      const pages = (pdf.toString('latin1').match(/\/Type\s*\/Page\b(?!s)/g) || []).length, fits = await js(`document.querySelector('#fit').textContent`);
      const spare = await js(`(()=>{const p=document.querySelector('.a4').cloneNode(true);p.classList.add('probe');document.body.append(p);const b=p.getBoundingClientRect(),l=p.lastElementChild.getBoundingClientRect();p.remove();return Math.round((b.bottom-l.bottom)/3.78)})()`);
      spares.push(spare); if (pages !== 1 || !/Fits on one/.test(fits)) bad.push(`${id}: ${pages} pages, "${fits}", ${spare}mm spare`);
      writeFileSync(join(out, `${id}${full ? '-full' : ''}.pdf`), pdf);
    }
    assert.deepEqual(bad, []); console.log(`     smallest space left: ${Math.min(...spares)} mm`);
  });
  await check('widths', 'the creator is credited in view on every screen and on the brief', async () => {
    for (const w of [390, 1440]) for (const h of ['#/', '#/story', '#/WCC', '#/compare', '#/WCC/pack', '#/RBKC-01', '#/RBKC-01/brief']) { await size(w, 850, w < 700); await open(h);
      assert.ok(await js(`(()=>{const e=document.querySelector('.by'),b=e.getBoundingClientRect();return e.textContent.includes('Created by Luca Barbieri')&&e.href==='https://github.com/lucabrbi'&&b.top>=0&&b.bottom<250&&b.width>120&&parseFloat(getComputedStyle(e).fontSize)>=16})()`), `${w}px ${h}`); }
    assert.match(await js(`document.querySelector('.a4 footer').innerText`), /created by Luca Barbieri/); await open('#/'); assert.match(await js(`document.querySelector('.credit').innerText`), /Created by\s+Luca Barbieri[\s\S]*© 2026 Luca Barbieri/);
  });
  await check('widths', 'nothing on the opening screens overlaps', async () => {
    for (const [w, h] of [[1920, 1080], [1512, 860], [1440, 700], [1280, 720], [1180, 820], [1024, 768], [820, 1180], [390, 844]]) for (const k of ['#/RBKC', '#/WCC']) { await size(w, h, w < 700); await open(k); await nap(150);
      const hits = await js(`(()=>{const e=[...document.querySelectorAll('.intro>*,#reading,.turn,.gauge li')].map(x=>{const r=document.createRange();r.selectNodeContents(x);const b=x.matches('.turn,.go,li')?[...x.querySelectorAll('button,a')].map(y=>y.getBoundingClientRect()):[...r.getClientRects()];return[x.className||x.id||x.tagName,b]});const o=[];for(let i=0;i<e.length;i++)for(let j=i+1;j<e.length;j++)for(const a of e[i][1])for(const b of e[j][1])if(a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1){o.push(e[i][0]+' on '+e[j][0]+' '+Math.round(b.top)+' '+Math.round(a.bottom))}return[...new Set(o)].slice(0,3)})()`);
      assert.deepEqual(hits, [], `${w}x${h} ${k}`); }
  });
  await check('widths', 'no sideways scrolling at 320, 390, 768, 1024 and 1440 pixels', async () => {
    for (const w of [320, 390, 768, 1024, 1440]) for (const h of ['#/', '#/story', '#/WCC', '#/compare', '#/RBKC/pack', '#/RBKC-01', '#/RBKC-07', '#/WCC-07', '#/RBKC-01/brief']) { await size(w, 850, w < 700); await open(h);
      const over = await js('document.documentElement.scrollWidth - innerWidth'); assert.ok(over <= 0, `${w}px ${h} overflows by ${over}`);
      if ([390, 1440].includes(w)) await shot(`${w}-${h.replace(/\W+/g, '_')}.png`); }
  });
  await check('', 'no script errors and no network requests', async () => assert.deepEqual(problems, []));
  console.log('Screenshots and PDFs: ' + out);
} catch (e) { console.error('FAIL ' + e.message); process.exitCode = 1; }
finally { sock.close(); const gone = new Promise(r => chrome.once('exit', r)); chrome.kill(); await Promise.race([gone, nap(4000)]); try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* temporary folder */ } process.exit(); }
