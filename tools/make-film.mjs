// © 2026 Luca Barbieri (https://github.com/lucabrbi). SPDX-License-Identifier: CPAL-1.0. Keep this credit visible wherever this is used.
// Records the story from the built file as a moving picture for the README, and a still for people who prefer less motion.
// Usage: node tools/make-film.mjs [frames folder]   (needs Google Chrome; set CHROME to use another path)  ->  docs/images/story.webp, story.jpg and social-preview.png
// It steps through the story one frame at a time, stores only the part of each frame that changed, and packs the frames into one animated WebP.
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os'; import { join } from 'node:path';
const root = new URL('..', import.meta.url), W = 1200, H = 675, OUT = 960, FPS = 12, QUALITY = .56, keep = process.argv[2]; if (keep) mkdirSync(keep, { recursive: true });
// [from, to, seconds, hold]: positions in the story. 1.5 is halfway through the second part.
const CUT = [[.2, .6, 2.4, 0], [1.09, 1.86, 5, .2], [2.12, 2.6, 1.8, .9], [3.08, 3.66, 3.4, .5], [4.09, 4.68, 2.4, .8], [5.05, 5.84, 4.6, 1.2], [6.25, 6.6, 2.6, 1]];
const frames = CUT.flatMap(([a, b, s, hold], k) => { const n = Math.round(s * FPS); return [...Array.from({ length: n }, (_, i) => ({ s: a + (b - a) * (i / (n - 1)), ms: 1000 / FPS })), ...(hold ? [{ s: b, ms: hold * 1000 }] : [])]; });
const profile = mkdtempSync(join(tmpdir(), 'flood-film-'));
const chrome = spawn(process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--enable-unsafe-swiftshader', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const ws = await new Promise((ok, no) => { let b = ''; chrome.stderr.on('data', d => { b += d; const m = /ws:\/\/\S+/.exec(b); if (m) ok(m[0]); }); setTimeout(() => no(new Error('Chrome did not start')), 20000); });
const page = (await (await fetch(`http://${new URL(ws).host}/json/list`)).json()).find(t => t.type === 'page');
const sock = new WebSocket(page.webSocketDebuggerUrl); await new Promise(r => { sock.onopen = r; });
let n = 0; const wait = new Map(); sock.onmessage = e => { const m = JSON.parse(e.data); if (m.id) { const [ok, no] = wait.get(m.id); m.error ? no(new Error(m.error.message)) : ok(m.result); } };
const send = (method, params = {}) => new Promise((ok, no) => { wait.set(++n, [ok, no]); sock.send(JSON.stringify({ id: n, method, params })); });
const js = async x => { const r = await send('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description); return r.result.value; };
const u24 = v => [v & 255, v >> 8 & 255, v >> 16 & 255], chunk = (id, b) => { const h = Buffer.alloc(8); h.write(id, 'latin1'); h.writeUInt32LE(b.length, 4); return Buffer.concat([h, b, Buffer.alloc(b.length % 2)]); };
// The picture data inside a WebP file, without its wrapper.
const inner = b => { for (let p = 12; p < b.length;) { const id = b.toString('latin1', p, p + 4), len = b.readUInt32LE(p + 4); if (id === 'VP8 ' || id === 'VP8L') return chunk(id, b.subarray(p + 8, p + 8 + len)); p += 8 + len + len % 2; } throw new Error('No picture in this WebP'); };
try {
  await send('Page.enable'); await send('Runtime.enable'); await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: new URL('flood-review-desk.html', root).href + '#/story' }); for (let i = 0; i < 100; i++) { await new Promise(r => setTimeout(r, 60)); if (await js(`document.readyState==='complete'&&!!globalThis.telling`).catch(() => false)) break; }
  await js(`(async()=>{await document.fonts.ready;const c=document.createElement('style');c.textContent='html{font-size:18.5px;scrollbar-width:none}.top,.play,.down{display:none!important}.card{position:fixed!important;top:47%!important;visibility:hidden}.card.on{visibility:visible}.sign{position:fixed;left:var(--side);bottom:1.1rem;z-index:9;font-weight:600;font-size:1rem}';document.head.append(c);const p=document.createElement('p');p.className='sign';p.textContent='Flood Review Desk, created by Luca Barbieri';document.body.append(p);
    const mk=()=>Object.assign(document.createElement('canvas'),{width:${OUT},height:${OUT * H / W}}).getContext('2d',{willReadFrequently:true});let now=mk(),was=null;
    globalThis.at=s=>new Promise(r=>{document.querySelectorAll('.card').forEach((c,i)=>c.classList.toggle('on',i===Math.floor(s)));const b=document.querySelectorAll('.beat')[Math.floor(s)].getBoundingClientRect();scrollTo(0,b.top+scrollY+b.height*(s%1)-innerHeight*.62);requestAnimationFrame(()=>requestAnimationFrame(r))});
    globalThis.pack=async png=>{const i=await createImageBitmap(await(await fetch('data:image/png;base64,'+png)).blob());now.imageSmoothingQuality='high';now.drawImage(i,0,0,${OUT},${OUT * H / W});const w=${OUT},h=${OUT * H / W},d=now.getImageData(0,0,w,h);let x0=w,y0=h,x1=-1,y1=-1;
      if(!was){x0=y0=0;x1=w-1;y1=h-1}else for(let y=0,p=0;y<h;y++)for(let x=0;x<w;x++,p+=4)if(Math.abs(d.data[p]-was.data[p])>5){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
      was=d;if(x1<0)return null;x0&=~1;y0&=~1;const c=Object.assign(document.createElement('canvas'),{width:x1-x0+1,height:y1-y0+1});c.getContext('2d',{alpha:false}).drawImage(now.canvas,-x0,-y0);const b=new Uint8Array(await(await new Promise(r=>c.toBlob(r,'image/webp',${QUALITY}))).arrayBuffer());let t='';for(let k=0;k<b.length;k+=8192)t+=String.fromCharCode(...b.subarray(k,k+8192));return{x:x0,y:y0,w:c.width,h:c.height,b:btoa(t)}}})()`);
  const film = []; let clock = 0;
  for (const [i, f] of frames.entries()) { await js(`at(${f.s})`); await js(`telling.frame(${f.s},${clock / 1000})`); await js('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))'); clock += f.ms;
    const png = (await send('Page.captureScreenshot', { format: 'png' })).data; if (keep) writeFileSync(join(keep, `${String(i).padStart(4, '0')}.png`), Buffer.from(png, 'base64'));
    const p = await js(`pack(${JSON.stringify(png)})`); if (p) film.push({ ...p, ms: f.ms }); else film.at(-1).ms += f.ms; }
  let carry = 0; const body = film.map(f => { const ms = Math.round(f.ms + carry); carry += f.ms - ms; return chunk('ANMF', Buffer.concat([Buffer.from([...u24(f.x / 2), ...u24(f.y / 2), ...u24(f.w - 1), ...u24(f.h - 1), ...u24(ms), 2]), inner(Buffer.from(f.b, 'base64'))])); });
  const data = Buffer.concat([Buffer.from('WEBP'), chunk('VP8X', Buffer.from([2, 0, 0, 0, ...u24(OUT - 1), ...u24(OUT * H / W - 1)])), chunk('ANIM', Buffer.from([13, 12, 11, 255, 0, 0])), ...body]), head = Buffer.alloc(8); head.write('RIFF'); head.writeUInt32LE(data.length, 4);
  writeFileSync(new URL('docs/images/story.webp', root), Buffer.concat([head, data]));
  await js('at(3.66)'); await js('telling.frame(3.66,0)'); await js('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))'); writeFileSync(new URL('docs/images/story.jpg', root), Buffer.from((await send('Page.captureScreenshot', { format: 'jpeg', quality: 86 })).data, 'base64'));
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 640, deviceScaleFactor: 1, mobile: false }); await new Promise(r => setTimeout(r, 300)); await js('at(.45)'); await js('telling.frame(.45,0)'); await js('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))'); writeFileSync(new URL('docs/images/social-preview.png', root), Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
  console.log(`docs/images/story.webp: ${film.length} frames, ${(clock / 1000).toFixed(1)} seconds, ${((data.length + 8) / 1048576).toFixed(2)} MB`);
} finally { sock.close(); const gone = new Promise(r => chrome.once('exit', r)); chrome.kill(); await Promise.race([gone, new Promise(r => setTimeout(r, 4000))]); try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* temporary folder */ } }
process.exit();
