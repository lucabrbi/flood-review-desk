// © 2026 Luca Barbieri (https://github.com/lucabrbi). SPDX-License-Identifier: CPAL-1.0. Keep this credit visible wherever this is used.
// The flood of 12 July 2021 and the documents that followed, told by scrolling. Every figure comes from the evidence files.
// The words are ordinary text. The pictures behind them repeat what the words say, so they are hidden from screen readers.
globalThis.Story = ({ main, data, S, RAIN, F, esc, model, ending, still }) => {
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = p => 1 - (1 - clamp(p)) ** 3, mix = (a, b, p) => a + (b - a) * p, claim = id => { const r = data.records.find(x => F.claimOf(x, id)); return { r, c: F.claimOf(r, id), s: data.sources[F.claimOf(r, id).source] }; };
  const month = s => { const [y, m, d = 15] = s.split('-').map(Number); return y * 12 + m - 1 + (d - 1) / 30.4; }, FLOOD = month('2021-07-12'), CUT = month(data.case.cutoff), NAMES = 'January February March April May June July August September October November December'.split(' ');
  const mm = (st, a, b) => { const x = RAIN.series.find(q => q.station === st && q.day === '2021-07-12').mm; return b == null ? x[a] : x.slice(a, b).reduce((p, q) => p + q, 0); };
  const FROM = 56, TO = 80, clock = q => `${String(Math.floor(q / 4)).padStart(2, '0')}:${String(Math.floor(q % 4) * 15).padStart(2, '0')}`; // 14:00 to 20:00, in quarter hours
  const peak = Array.from({ length: TO - FROM }, (_, i) => FROM + i).reduce((a, q) => mm('putney', q) > mm('putney', a) ? q : a), pair = data.case.rain.pair, counts = data.case.counts, top = S.streets[0];
  const rows = F.longestGapFirst(data).map(r => ({ r, gap: F.gapMonths(data, r), t: [...new Set(r.claims.map(c => month(data.sources[c.source].sort)))].sort((a, b) => a - b) })), longest = rows.filter(x => x.gap === rows[0].gap), ask = longest[0].r;
  const words = n => ['no', 'one', 'two', 'three', 'four', 'five', 'six'][n] || String(n), Cap = t => t[0].toUpperCase() + t.slice(1);
  const from = (id, text) => { const { r, c, s } = claim(id); return `<a href="#/${r.id}/${c.id}">${esc(text || `${s.short}, ${F.pageText(c)}`)}</a>`; };
  const sum = data.records.length;

  const beats = [
    [1.5, `<h1 tabindex="-1">What happened after the rain stopped</h1><p>On 12 July 2021 a storm flooded homes and other buildings in ${esc(data.case.title)}. This is that afternoon, and the public documents that followed it up to ${esc(data.case.cutoffLabel)}.</p><p class="credits">Created by <a href="https://github.com/lucabrbi" target="_blank" rel="noopener author">Luca Barbieri</a></p><p class="down" aria-hidden="true">Scroll</p>`],
    [2.4, `<h2>First, the rain</h2><p>At Putney Heath, outside the borough, ${mm('putney', 60, 66).toFixed(1)} mm fell between 15:00 and 16:30. The heaviest quarter of an hour, marked ${clock(peak)}, brought ${mm('putney', peak).toFixed(1)} mm.</p><p class="cited">Environment Agency gauge readings. The rain on this screen gets heavier and lighter with them.</p>`],
    [1.7, `<h2>The Holland Park gauge missed most of it</h2><p>In the same 90 minutes the gauge there caught ${pair[0].mm.toFixed(1)} mm. Rainfall radar showed ${pair[1].mm.toFixed(1)} mm in the same place. The investigation asked the Environment Agency to improve or replace the gauge.</p><p class="cited">${from('S19-under')}</p>`],
    [2.2, `<h2>Then, the streets</h2><p>${S.streets.length} streets had ${words(S.smallest)} or more properties reported flooded. ${esc(top.name)} had the most, with ${top.count}.</p><p>Each column is one street, and its height is a number of properties. It is not a depth of water.</p><p class="cited">${from('ADD25-785', `${data.sources[S.source].short}, ${S.table}`)}</p>`],
    [2, `<h2>${Cap(words(counts.length))} documents, ${words(counts.length)} counts</h2><p>How many properties flooded? It depends which document you open, because they do not all measure the same thing.</p><ul class="cited">${counts.map(n => `<li>${from(n.claim, `${n.shown} ${n.what}: ${claim(n.claim).s.short}`)}</li>`).join('')}</ul>`],
    [3, `<h2>Then, the follow-up</h2><p>Each line is one of ${sum} things a council document said should happen, or should be looked at. It stops at the latest public source we found.</p><p>${Cap(words(longest.length))} of them stop at June 2022, ${longest[0].gap} months before we last checked. That means we found nothing later. It does not mean nothing was done.</p><p class="cited">${longest.map(x => `<a href="#/${x.r.id}">${esc(x.r.title)}</a>`).join('<br>')}</p>`],
    [1.6, `<h2>What would you ask?</h2><p>This desk turns each gap into a question for committee, with the page behind every claim. Here is one it drafted:</p><blockquote>${esc(ask.question)}</blockquote><p class="go"><a class="button primary" href="#/${ask.id}">Follow this one up</a><a class="button" href="#/RBKC">See all ${sum}</a></p>`],
  ];
  document.title = 'What happened after the rain stopped | Flood Review Desk';
  main.innerHTML = `<article class="story"><div class="stage3d" aria-hidden="true"><div class="ground"></div><canvas class="ink"></canvas></div>
    <div class="beats">${beats.map(([h, t], i) => `<section class="beat" style="--h:${h}"><div class="card${i ? '' : ' first'}">${t}</div></section>`).join('')}</div>
    ${still() ? '' : '<button type="button" class="play" aria-pressed="false">Play the story</button>'}</article>${ending()}`;
  const $ = s => main.querySelector(s), ground = $('.ground'), ink = $('.ink'), g = ink.getContext('2d'), box = [...main.querySelectorAll('.beat')], cards = [...main.querySelectorAll('.card')], css = getComputedStyle(document.documentElement), HEAD = css.getPropertyValue('--head'), BODY = css.getPropertyValue('--body');
  ground.append(model.canvas); let W = 0, H = 0, k = 1, small = false, room = [], part = 0;

  // --- Drawing helpers ------------------------------------------------------------------------
  const text = (t, x, y, size, { font = HEAD, weight = 700, colour = '#f4f4f1', align = 'left' } = {}) => { g.font = `${weight} ${size}px ${font}`; g.fillStyle = colour; g.textAlign = align; g.fillText(t, x, y); return g.measureText(t).width; };
  const line = (x0, y0, x1, y1, w, colour = '#fff', dash) => { g.beginPath(); g.setLineDash(dash || []); g.moveTo(x0, y0); g.lineTo(x1, y1); g.lineWidth = w; g.strokeStyle = colour; g.stroke(); g.setLineDash([]); };
  const hatch = (x, y, w, h) => { if (h < 1) return; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.strokeStyle = '#fff'; g.lineWidth = 1.6; g.beginPath(); for (let i = -h; i < w; i += 8) { g.moveTo(x + i, y + h); g.lineTo(x + i + h, y); } g.stroke(); g.restore(); g.lineWidth = 2; g.strokeStyle = '#fff'; g.strokeRect(x, y, w, h); };
  const free = () => room[part] - H * .06 - 30;
  const area = () => small ? [W * .06, H * .06, W * .88, clamp(free(), 0, H * .43)] : /* in a short window, only what the words leave free */ [W * .46, H * .13, W * .54 - Math.max(20, W * .05), H * .74];
  const seed = n => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };

  function rain(p, t) {
    const q = mix(FROM, TO, clamp((p - .1) / .72)), i = Math.min(TO - 1, Math.floor(q)), now = q >= TO ? 0 : mix(mm('putney', i), mm('putney', Math.min(TO, i + 1)), q - i), [x, y, w, h] = area();
    const n = Math.round(now * (small ? 12 : 34)), tall = H + 160; g.lineCap = 'butt';
    for (let d = 0; d < n; d++) { const a = seed(d + 1), b = seed(d + 500), len = 34 + b * 70, py = ((seed(d + 900) + t * (1.05 + b * .7)) % 1) * tall - 120, px = a * (W + 160) - 60 - py * .12; line(px, py, px - len * .12, py + len, 1 + b * .7, `rgba(255,255,255,${(.2 + b * .42) * ((small ? py > H * .5 : px < W * .43) ? .3 : 1)})`); }
    const base = y + h, plot = h * (small ? .5 : .56), step = w / (TO - FROM), size = clamp(w * .2, 58, 150);
    text(clock(Math.min(q, TO)), x, y + size * .74, size); text(`${mm('putney', FROM, Math.min(TO, i + (q >= TO ? 1 : 0))).toFixed(1)} mm since 14:00`, x + 2, y + size * .74 + clamp(size * .3, 24, 40), clamp(size * .19, 17, 27), { font: BODY, weight: 500 });
    for (let j = FROM; j < TO; j++) { const v = mm('putney', j) / 18 * plot * clamp(q - j), bx = x + (j - FROM) * step; if (v > .5) { g.fillStyle = '#fff'; g.fillRect(bx, base - v, step - 2, v); } }
    line(x, base, x + w, base, 2); for (let hr = 14; hr <= 20; hr += small ? 2 : 1) text(`${hr}:00`, x + (hr * 4 - FROM) * step, base + 24, 15, { font: BODY, weight: 400, colour: '#b4babc', align: hr === 14 ? 'left' : hr === 20 ? 'right' : 'center' });
  }
  function gauge(p) {
    const [x, y, w, h] = area(), e = ease((p - .12) / .5), bw = Math.min(w * .3, 210), tall = h - (small ? 66 : 110), base = y + h - 10;
    pair.forEach((b, i) => { const bx = x + (small ? w * .08 : w * .1) + i * (bw + w * .14), v = b.mm / 60 * tall * e; if (b.radar) hatch(bx, base - v, bw, v); else { g.fillStyle = '#fff'; g.fillRect(bx, base - v, bw, v); }
      text(`${(b.mm * e).toFixed(1)} mm`, bx, base - v - 14, small ? 30 : 46); text(b.radar ? 'Radar' : 'Gauge', bx, base + 26, small ? 16 : 19, { font: BODY, weight: 500 }); }); line(x, base, x + w, base, 2);
  }
  function tag(p) { const q = clamp((p - .45) / .12) && model.shown() > .95 && model.place(0); if (!q) return; const name = `${top.count}  ${top.name}`; g.globalAlpha *= clamp((p - .45) / .12); g.font = `700 ${small ? 17 : 22}px ${HEAD}`; const w = g.measureText(name).width + 20, x = clamp(q.x - w / 2, 8, W - w - 8), y = Math.max(8, q.y - 60); line(q.x, q.y, q.x, y + 34, 2); g.fillStyle = '#fff'; g.fillRect(x, y, w, 34); text(name, x + 10, y + 24, small ? 17 : 22, { colour: '#000' }); }
  function staff(p) {
    const [x, y, w, h] = area(), max = data.case.scale.max, sw = small ? 46 : 72, sx = x + w - sw, u = h / max, big = Math.min(small ? 25 : 46, 102 * u); /* small enough that 500 and 600 stay apart */ g.fillStyle = '#fff'; g.fillRect(sx, y, sw, h); g.fillStyle = '#000';
    for (let v = 0; v < max; v += 20) g.fillRect(sx + sw * (v % 100 < 50 ? .16 : .45), y + h - (v + 10) * u, sw * .4, 10 * u);
    for (let v = 0; v < max; v += 100) { g.fillRect(sx + sw * .16, y + h - (v + 50) * u, sw * .12, 50 * u); g.fillRect(sx + sw * .73, y + h - (v + 90) * u, sw * .12, 40 * u); }
    for (const v of data.case.scale.ticks) { const s = small ? 15 : 21; g.fillStyle = '#fff'; g.fillRect(sx + sw - s * 1.85, y + h - v * u - s * .55, s * 1.85, s * 1.1); text(String(v), sx + sw - 3, y + h - v * u + s * .38, s, { colour: '#000', align: 'right' }); }
    counts.forEach((n, i) => { const e = ease((p - .1 - i * .15) / .16); if (!e) return; const ly = y + h - n.value * u, a = g.globalAlpha; g.globalAlpha = a * e; line(sx - w * .74 * e, ly, sx, ly, 2.5); text(n.shown, sx - 16, ly - big * .26, big, { align: 'right' }); if (!small) text(n.what, sx - w * .74, ly - 13, 17, { font: BODY, weight: 400, colour: '#b4babc' }); g.globalAlpha = a; });
  }
  function lines(p) {
    const [x, y, w, h] = area(), q = clamp((p - .06) / .66), now = mix(FLOOD, CUT, q), head = small ? 40 : 74, R = small ? 30 : 54, x1 = x + w - R, X = t => mix(x, x1, (t - FLOOD) / (CUT - FLOOD)), step = (h - head) / rows.length, done = clamp((p - .74) / .08), m = Math.floor(now);
    text(`${NAMES[m % 12]} ${Math.floor(m / 12)}`, x, y + (small ? 24 : 40), small ? 30 : 54);
    for (let yr = 2022; yr <= 2026; yr++) { line(X(yr * 12), y + head - 6, X(yr * 12), y + h, 1, '#2f3436'); text(String(yr), X(yr * 12), y + h + (small ? 14 : 20), small ? 12 : 15, { font: BODY, weight: 400, colour: '#b4babc', align: 'center' }); }
    rows.forEach((r, i) => { const cy = y + head + step * (i + .5), a = r.t[0], b = r.t.at(-1), end = Math.min(now, b), first = i < longest.length, keep = g.globalAlpha; if (now < a) return; g.globalAlpha = keep * (first ? 1 : 1 - done * .62);
      line(X(a), cy, X(end), cy, 3); if (now > b) for (let gx = X(b) + 5; gx < X(now); gx += 6) line(gx, cy - step * .22, gx, cy + step * .22, 1.2, first ? '#fff' : '#a2aaad');
      for (const t of r.t.slice(1)) if (now >= t) { const s = Math.min(6, step * .32); line(X(t), cy - s, X(t), cy + s, 2.6); }
      g.beginPath(); g.arc(X(a), cy, Math.min(6, step * .32), 0, 7); g.fillStyle = '#0b0c0d'; g.fill(); g.lineWidth = 2.2; g.strokeStyle = '#fff'; g.stroke();
      if (done && first && (step > 11 || !i)) { const n = step > 11 ? [cy + Math.min(small ? 7 : 11, step * .4), Math.min(small ? 20 : 31, step * 1.12)] : [cy + step * (longest.length - 1) / 2 + 6, 17]; g.globalAlpha = keep * done; text(String(r.gap), x + w, n[0], n[1], { align: 'right' }); } g.globalAlpha = keep; });
    if (done) { g.globalAlpha *= done; text('months', x + w, y + head - 8, 14, { font: BODY, weight: 400, colour: '#b4babc', align: 'right' }); }
  }
  // Where the camera is, and how bright the ground is, at the start and end of each part.
  const V = (yaw, pitch, zoom, x, light, grow = 0) => ({ yaw, pitch, zoom, x, light, grow });
  const shots = [[V(-.1, 1.4, 1.3, .44, 1), V(-.35, 1.05, 1.45, .42, .9)], [V(-.35, 1.05, 1.45, .42, .5), V(-.6, .9, 1.4, .42, .3)], [V(-.6, .9, 1.4, .42, .1), V(-.7, .8, 1.4, .42, .1)], [V(-1.2, .72, 1.35, .38, 1), V(-.2, .6, 2, .34, 1, 1)], [V(-.2, .6, 2, .34, .1, 1), V(-.1, .6, 2, .34, .08, 1)], [V(.05, .5, 1.6, .34, 0, 1), V(.1, .6, 1.4, .34, 0, 1)], [V(-.8, .6, 1.7, .38, .95, 1), V(-.35, .75, 1.45, .4, .95, 1)]];
  const pictures = [null, rain, gauge, tag, staff, lines, null];
  function frame(s, t) {
    const i = clamp(Math.floor(s), 0, shots.length - 1), p = clamp(s - (part = i)), [a, b] = shots[i], v = {}, next = shots[i + 1]?.[0];
    for (const n of Object.keys(a)) v[n] = n === 'grow' ? mix(a.grow, b.grow, ease((p - .08) / .4)) : mix(a[n], b[n], p); if (next) v.light = mix(v.light, next.light, clamp((p - .9) / .1));
    ground.style.opacity = v.light.toFixed(3); if (v.light > .01) model.scene({ ...v, shift: small ? .02 : v.x + clamp((1440 - W) / 1600, 0, .14), lift: small ? .5 + (i ? 0 : .12 * (1 - p)) : .02, zoom: v.zoom * (small ? 1.15 : 1) });
    g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H); g.textBaseline = 'alphabetic'; g.globalAlpha = Math.min(clamp(p / .07), i < 6 ? clamp((1 - p) / .07) : 1); if (!small || i === 3 || free() > 105) pictures[i]?.(p, t); g.globalAlpha = 1; // a phone on its side has room for the words only
    cards.forEach((c, n) => { c.style.opacity = small ? clamp(1 - (s - n - 1) / .1) : ''; }); // on a phone the words sit under the picture, so the last card fades as the next one arrives
  }

  // --- Scrolling moves the story. It eases a little so a mouse wheel does not jump. -------------
  const where = () => { const y = innerHeight * (small ? 1 : .62); let s = 0; box.forEach((b, i) => { const r = b.getBoundingClientRect(); if (r.top <= y) s = i + clamp((y - r.top) / r.height, 0, .9999); }); return s; };
  let s = where(), reel = 0, playing = false, last = 0, busy = false, film = false;
  const tick = t => { if (!ink.isConnected || film) { busy = false; return; } const dt = Math.min(60, t - last || 16); last = t; if (playing) { if (Math.abs(scrollY - reel) > 40) reel = scrollY; reel += dt * innerHeight / 3400; scrollTo(0, reel); /* own position, because some browsers drop part of a pixel */ if (scrollY + innerHeight >= $('.story').getBoundingClientRect().bottom + scrollY) play(false); }
    const to = still() ? Math.floor(where()) + .86 : where(), was = s; s = still() || Math.abs(to - s) > 2 ? to : s + (to - s) * (1 - Math.exp(-dt / 90)); if (Math.abs(to - s) < .0004) s = to; frame(s, still() ? 0 : t / 1000); const b = $('.play'); if (b) b.hidden = !playing && $('.story').getBoundingClientRect().bottom < innerHeight;
    if (playing || s !== was || (!still() && s >= 1 && s < 2 && $('.story').getBoundingClientRect().bottom > 0)) requestAnimationFrame(tick); else busy = false; };
  const wake = () => { if (busy || !ink.isConnected) return; busy = true; last = performance.now(); requestAnimationFrame(tick); };
  const play = on => { playing = on; reel = scrollY; const b = $('.play'); if (b) { b.textContent = on ? 'Pause' : 'Play the story'; b.setAttribute('aria-pressed', on); } document.documentElement.classList.toggle('playing', on); if (on) wake(); };
  $('.play')?.addEventListener('click', () => { if (!playing && scrollY + innerHeight * 1.2 > $('.story').getBoundingClientRect().bottom + scrollY) scrollTo(0, 0); play(!playing); });
  const halt = e => { if (playing && !e.target.closest?.('.play')) play(false); };
  const watch = new ResizeObserver(() => { const b = ink.getBoundingClientRect(); if (!b.width) return; [W, H] = [b.width, b.height]; k = Math.min(2, devicePixelRatio || 1); ink.width = Math.round(W * k); ink.height = Math.round(H * k); small = innerWidth <= 820; room = cards.map(c => H - c.offsetHeight); frame(s, 0); wake(); }); watch.observe(ink);
  const off = new AbortController(), on = { passive: true, signal: off.signal }; addEventListener('scroll', wake, on); for (const n of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(n, halt, on);
  return { stop() { off.abort(); watch.disconnect(); play(false); model.free(); }, parts: beats.length, frame(at, t) { film = true; frame(at, t); } };
};
