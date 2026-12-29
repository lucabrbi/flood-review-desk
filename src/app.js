// © 2026 Luca Barbieri (https://github.com/lucabrbi). SPDX-License-Identifier: CPAL-1.0. Keep this credit visible wherever this is used.
(() => {
  const F = globalThis.FRD, read = id => JSON.parse(document.getElementById(id).textContent), cases = read('data'), pages = read('pages'), STREETS = read('streets'), RAIN = read('rain');
  const FIRST = Object.keys(cases)[0], told = cases.RBKC && STREETS.RBKC && document.getElementById('relief-RBKC'); let data = cases[FIRST];
  const $ = s => document.querySelector(s), main = $('#main'), KEY = 'flood-review-desk.notes';
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const when = iso => new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  const list = a => a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`, still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const say = t => { $('#live').textContent = ''; setTimeout(() => { $('#live').textContent = t; }, 30); };
  const warn = t => { $('#alert').textContent = t; $('#alert').hidden = !t; };

  let notes = F.emptyNotes(), storable = true;
  function load() {
    let raw; try { raw = localStorage.getItem(KEY); } catch { storable = false; }
    if (raw) try { notes = F.mergeNotes(F.emptyNotes(), JSON.parse(raw)); for (const [id, n] of Object.entries(JSON.parse(raw).records)) if (n.draft) notes = F.saveDraft(notes, id, n.draft); }
      catch { warn('Your saved notes could not be read, so they are not shown. Load a backup file to get them back.'); }
    if (!storable) warn('This browser is not letting the page save notes. Use "Back up my notes" before you close it.');
  }
  function store() {
    try { localStorage.setItem(KEY, JSON.stringify(notes)); return true; }
    catch { warn('Your notes could not be saved in this browser. Use "Back up my notes" before you close the page.'); return false; }
  }
  function download(name, type, text) {
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([text], { type })), download: name });
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  async function copy(text, done) {
    try { await navigator.clipboard.writeText(text); }
    catch { const t = Object.assign(document.createElement('textarea'), { value: text }); t.style.cssText = 'position:fixed;top:0;opacity:0'; document.body.append(t); t.select(); const ok = document.execCommand('copy'); t.remove(); if (!ok) return say('This browser would not copy the text.'); }
    done?.(); say('Copied.');
  }
  const flash = b => { const was = b.textContent; b.textContent = 'Copied'; setTimeout(() => { b.textContent = was; }, 1600); };

  // --- Time: every record on the same line, from the flood to the evidence cut-off -------------
  const year = s => { const [y, m = 1, d = 15] = s.split('-').map(Number); return y + (m - 1 + (d - 1) / 30.4) / 12; };
  let EVENT, CUT, YEARS; const span = () => { EVENT = year(data.case.eventDate); CUT = year(data.case.cutoff); YEARS = []; for (let y = Math.ceil(EVENT); y < CUT; y++) if (y - EVENT > .3 && CUT - y > .3) YEARS.push(y); };
  const pos = t => ((t - EVENT) / (CUT - EVENT) * 100).toFixed(2), at = c => year(data.sources[c.source].sort);
  const short = s => s.date.replace(/^Last updated |^Undated, (file saved |read )/, '');
  const ups = n => `${n} follow-up${n === 1 ? '' : 's'}`, months = n => `${n} month${n === 1 ? '' : 's'}`;

  function track(r, chosen) {
    const rc = F.claimOf(r, r.recommendation), t = r.claims.map(at), first = Math.min(...t), last = Math.max(...t), seen = new Set([rc.source]);
    const marks = r.claims.filter(c => !seen.has(c.source) && seen.add(c.source)), tip = c => `${data.sources[c.source].short}: ${short(data.sources[c.source])}`;
    const on = c => chosen && F.claimOf(r, chosen).source === c.source ? ' on' : '';
    return `<span class="track" aria-hidden="true">${YEARS.map(y => `<i class="yr" style="left:${pos(y)}%"></i>`).join('')}<i class="solid" style="left:${pos(first)}%;right:${100 - pos(last)}%"></i><i class="gap" style="left:${pos(last)}%"></i>` +
      marks.map(c => `<i class="ev${on(c)}" data-tip="${esc(tip(c))}" style="left:${pos(at(c))}%"></i>`).join('') + `<i class="rec${on(rc)}" data-tip="${esc(tip(rc))}" style="left:${pos(at(rc))}%"></i></span>`;
  }
  const axis = () => `<span class="years"><i class="end" style="left:0">Flood</i>${YEARS.map(y => `<i style="left:${pos(y)}%">${y}</i>`).join('')}<i class="end last">${esc(data.case.cutoffLabel.replace(/^(\d+ \w{3})\w*/, '$1'))}</i></span>`;

  // --- Opening screen: the borough's ground, the four counts, then the review queue ------------
  const models = {}, recordFor = claim => data.records.find(r => F.claimOf(r, claim));
  function gauge() {
    if (!data.case.counts?.length) return '';
    const { max, ticks } = data.case.scale, days = [...new Set(data.case.counts.map(n => n.day))];
    const blocks = Array.from({ length: max / 20 }, (_, i) => { const v = i * 20, half = v % 100 < 50; return `<path d="M${half ? 12 : 34} ${max - v - 10}h30v10h-30z"/>`; }).join('');
    const spine = Array.from({ length: max / 100 }, (_, i) => `<path d="M12 ${max - i * 100 - 50}h9v50h-9zM55 ${max - i * 100 - 90}h9v40h-9z"/>`).join('');
    const link = n => `<a href="#/${recordFor(n.claim).id}/${n.claim}"><strong>${esc(n.shown)}</strong><span>${esc(n.day ? n.what.replace(` on ${n.day}`, '') : n.what)}</span><span class="from">${esc(data.sources[F.claimOf(recordFor(n.claim), n.claim).source].short)}</span></a>`;
    const marks = days[0] ? days.map(d => data.case.counts.filter(n => n.day === d)) : data.case.counts.map(n => [n]);
    return `<div class="gauge${days[0] ? ' days' : ''}" role="group" aria-label="Published counts of properties, drawn to scale"><div class="board" aria-hidden="true"><svg viewBox="0 0 76 ${max}" preserveAspectRatio="none">${blocks}${spine}</svg>${ticks.map(n => `<b style="bottom:${n / max * 100}%">${n}</b>`).join('')}</div>
        <ul>${marks.map(g => `<li style="--v:${Math.max(...g.map(n => n.value)) / max}">${g[0].day ? `<b class="day">${esc(g[0].day)}</b>` : ''}${[...g].sort((a, b) => b.value - a.value).map(link).join('')}</li>`).join('')}</ul></div>`;
  }
  function hero() {
    const map = document.getElementById(`relief-${data.case.id}`);
    return `<section class="hero${map ? '' : ' bare'}" aria-labelledby="title">
      ${map ? '<div class="model" id="model"></div>' : ''}
      <div class="intro"><p class="case">${esc(data.case.title)}, ${esc(data.case.event)}</p><h1 id="title" tabindex="-1">${esc(data.case.heading)}</h1>
        <p>${esc(data.case.intro)}</p>
        <p class="go"><a class="button primary" href="#queue" id="toqueue">See ${data.records.length === 1 ? 'the follow-up' : `the ${ups(data.records.length)}`}</a>${data.case.second ? `<a class="button" href="#/${data.case.second.record}">${esc(data.case.second.label)}</a>` : ''}${told && data.case.id === 'RBKC' ? '<a class="button tale" href="#/story">Watch the flood unfold</a>' : ''}</p></div>
      ${gauge()}
      ${map ? `<div class="instrument"><p id="reading"></p><div class="turn" id="turn"><button type="button" id="columns" aria-pressed="true">Flooded streets</button><button type="button" id="above" aria-pressed="false">View from above</button><button type="button" data-turn="-.5">Turn left</button><button type="button" data-turn=".5">Turn right</button></div></div>` : ''}
    </section>`;
  }
  const modelOf = id => { if (!models[id]) { models[id] = Relief(document.createElement('canvas'), read(`relief-${id}`), STREETS[id].streets); models[id].canvas.setAttribute('aria-hidden', 'true'); } return models[id]; };
  function wireModel() {
    const id = data.case.id, S = STREETS[id], first = !models[id], model = modelOf(id);
    $('#model').append(model.canvas);
    const rest = `Each column is a street. Its height is the number of properties reported flooded, ${S.smallest} or more. ${model.is3d ? 'Ground height is drawn 14 times taller. This is not flood extent.' : 'This is not flood extent.'}`, reading = t => { const e = $('#reading'); if (e) e.textContent = t; };
    for (const b of document.querySelectorAll('#turn [data-turn], #above')) b.hidden = !model.is3d;
    reading(rest);
    model.onread = p => reading(p ? `Ground ${p.metres.toFixed(0)} m above sea level at ${p.lat.toFixed(4)}° N, ${Math.abs(p.lon).toFixed(4)}° W` : rest);
    model.onstreet = i => reading(`${S.streets[i].name}: ${S.streets[i].count} properties reported flooded`);
    // Name the three tallest columns, and drop a name when it would sit on another one or run off the picture.
    const tags = S.streets.slice(0, 3).map(s => { const e = document.createElement('span'); e.className = 'tag'; e.setAttribute('aria-hidden', 'true'); e.innerHTML = `<b>${s.count}</b> ${esc(s.name)}`; $('#model').append(e); return e; });
    model.onframe = () => { const [w, h] = model.size(), placed = [];
      tags.forEach((e, i) => { const q = model.place(i), W = e.offsetWidth, H = e.offsetHeight, box = q && [q.x - W / 2, q.y - H - 20, W, H], clash = !q || model.shown() < .95 || box[0] < 4 || box[1] < 4 || q.x + W / 2 > w - 4 || q.y > h || placed.some(([a, b, c, d]) => box[0] < a + c + 6 && a < box[0] + W + 6 && box[1] < b + d + 4 && b < box[1] + H + 4) || covered(q, W, H);
        e.style.visibility = clash ? 'hidden' : 'visible'; if (!clash) { placed.push(box); e.style.transform = `translate(${box[0].toFixed(1)}px,${box[1].toFixed(1)}px)`; } }); };
    const area = $('#model'), covered = (q, W, H) => { const m = area.getBoundingClientRect(); const text = document.createRange(), boxes = [...document.querySelectorAll('.intro>*, .gauge a, .gauge .day, .board')].flatMap(e => { text.selectNodeContents(e); return e.matches('.intro>*') ? [...text.getClientRects()] : [e.getBoundingClientRect()]; }); return boxes.some(b => q.x + m.left - W / 2 < b.right + 6 && q.x + m.left + W / 2 > b.left - 6 && q.y + m.top - H - 20 < b.bottom && q.y + m.top > b.top); };
    if (first) model.intro(); else { model.above(false); model.streets(true, 0); }
    $('#turn').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.turn) return model.turn(Number(b.dataset.turn));
      const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); b.id === 'above' ? model.above(on) : model.streets(on); });
  }

  // --- The flood itself: which streets, and what the rain gauges caught ------------------------
  function streets() {
    if (!STREETS[data.case.id]) return '';
    const S = STREETS[data.case.id], s = data.sources[S.source], most = S.streets[0].count, page = Math.min(...S.streets.map(x => x.page)), first = 10;
    const bar = x => `<li><span>${esc(x.name)}</span><i aria-hidden="true"><b style="width:${x.count / most * 100}%"></b></i><strong>${x.count}<span class="sr"> properties</span></strong></li>`;
    return `<section class="where" aria-labelledby="wh"><div><h2 id="wh">${S.streets.length} streets had ${S.smallest} or more flooded properties</h2>
        <p class="lede">Another ${S.smaller} streets had fewer than ${S.smallest}. We count them but do not name them, so that no home stands out. ${esc(data.case.streetsNote)}</p>
        <p class="lede">${esc(data.case.streetsFrom)} A street that is missing may only mean that nobody reported it.</p>
        <p><a class="button" href="${esc(s.url)}#page=${page}" target="_blank" rel="noopener">Open ${esc(S.table)}, page ${page}</a></p></div>
      <div><ol class="bars">${S.streets.slice(0, first).map(bar).join('')}</ol>${S.streets.length > first ? `<details><summary>Show the other ${S.streets.length - first} streets</summary><ol class="bars">${S.streets.slice(first).map(bar).join('')}</ol></details>` : ''}</div></section>`;
  }
  const clock = q => `${String(Math.floor(q / 4)).padStart(2, '0')}:${String(q % 4 * 15).padStart(2, '0')}`;
  function rain() {
    if (!data.case.rain) return '';
    const R = data.case.rain, s = data.sources[R.cite.source], top = 18, cols = c => RAIN.series.find(x => x.station === c.station && x.day === c.day);
    const chart = c => { const d = cols(c), a = c.from * 4, b = c.to * 4, total = d.mm.reduce((x, y) => x + y, 0);
      const bars = d.mm.slice(a, b).map((mm, i) => { const q = a + i, r = c.radar && c.radar.at * 4 === q ? c.radar.mm : 0; return `<i data-tip="${clock(q)}: gauge ${mm.toFixed(1)} mm${r ? `, radar ${r} mm` : ''}">${r ? `<u style="height:${r / top * 100}%"></u>` : ''}<b style="height:${mm / top * 100}%"></b></i>`; }).join('');
      return `<figure class="rain"><figcaption><strong>${esc(c.title)}</strong><span>${total.toFixed(1)} mm in the day. Readings marked ${d.quality.toLowerCase()}.</span></figcaption>
        <div class="plot" aria-hidden="true">${[5, 10, 15].map(n => `<em style="bottom:${n / top * 100}%">${n}${n === 15 ? ' mm' : ''}</em>`).join('')}${c.radar ? `<span class="note" style="left:${((c.radar.at - c.from) * 4 + 1) / (b - a) * 100}%;bottom:${c.radar.mm / top * 100}%">Radar at ${c.radar.at}:00: ${c.radar.mm} mm</span>` : ''}<div>${bars}</div></div>
        <div class="hours" aria-hidden="true">${Array.from({ length: c.to - c.from + 1 }, (_, i) => `<span style="left:${i / (c.to - c.from) * 100}%">${c.from + i}:00</span>`).join('')}</div></figure>`; };
    const hours = c => Array.from({ length: c.to - c.from }, (_, i) => cols(c).mm.slice((c.from + i) * 4, (c.from + i) * 4 + 4).reduce((x, y) => x + y, 0).toFixed(1));
    return `<section class="storm" aria-labelledby="sth"><h2 id="sth">${esc(R.heading)}</h2><div class="stormtext"><p class="lede">${esc(R.text)}</p>
        ${R.pair ? `<ul class="pair">${R.pair.map(p => `<li><span>${esc(p.label)}</span><i class="${p.radar ? 'radar' : ''}" aria-hidden="true" style="width:${p.mm / Math.max(...R.pair.map(x => x.mm)) * 100}%"></i><strong>${p.mm.toFixed(1)} mm</strong></li>`).join('')}</ul>` : ''}</div>
      <div class="charts">${R.charts.map(chart).join('')}</div>
      <p class="go"><a class="button" href="#/${R.record}">Follow up the rain gauges</a><a class="button" href="${esc(s.url)}#page=${R.cite.pdfPage}" target="_blank" rel="noopener">Open the report at page ${R.cite.pdfPage}</a></p>
      <details><summary>Show these readings as a table</summary><table><caption>Rain in each hour, in millimetres</caption>${R.charts.map(c => `<tbody><tr><th scope="row">${esc(c.title)}</th>${hours(c).map((v, i) => `<td><span>${c.from + i}:00</span>${v}</td>`).join('')}</tr></tbody>`).join('')}</table></details></section>`;
  }
  function latestNews() {
    const seen = new Set(), rows = data.records.flatMap(r => r.claims.filter(c => c.id !== r.recommendation).map(c => ({ r, c, s: data.sources[c.source] }))).sort((a, b) => b.s.sort.localeCompare(a.s.sort) || a.r.id.localeCompare(b.r.id)).filter(x => !seen.has(x.c.source + x.r.id) && seen.add(x.c.source + x.r.id)).slice(0, 6);
    return `<section class="news" aria-labelledby="nh"><h2 id="nh">The newest evidence</h2><ol>${rows.map(({ r, c, s }) => `<li><a href="#/${r.id}/${c.id}"><span>${esc(s.date)}</span><strong>${esc(c.says)}</strong><span>${esc(r.title)}</span></a></li>`).join('')}</ol></section>`;
  }
  function shelf() {
    const cited = {}; for (const c of data.records.flatMap(r => r.claims)) if (c.pdfPage) (cited[c.source] ||= new Set()).add(c.pdfPage);
    const S = STREETS[data.case.id], more = (id, p) => (cited[id] ||= new Set()).add(p); S?.streets.forEach(x => more(S.source, x.page)); if (data.case.rain) more(data.case.rain.cite.source, data.case.rain.cite.pdfPage);
    const total = Object.values(data.sources).reduce((n, s) => n + (s.pages || 0), 0), used = Object.values(cited).reduce((n, s) => n + s.size, 0);
    return `<section class="shelf" aria-labelledby="sh"><h2 id="sh">${total ? `${used} pages out of ${total} hold the evidence` : 'Where the evidence comes from'}</h2><p class="lede">Each bar is one page of a council document. The tall bars are the pages this case cites. ${esc(data.case.notReviewed)} ${esc(data.case.excluded || '')}</p>
      <ul>${Object.entries(data.sources).map(([id, s]) => { const p = [...(cited[id] || [])].sort((a, b) => a - b); return `<li><p><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)}</a><span>${esc(s.date)}. ${s.pages ? `Cites page${p.length > 1 ? 's' : ''} ${list(p)} of ${s.pages}.` : 'Web page, so it has no page numbers.'}</span></p>
        <span class="spines" aria-hidden="true">${Array.from({ length: s.pages || 1 }, (_, i) => `<i${cited[id]?.has(i + 1) || !s.pages ? ' class="cited"' : ''}></i>`).join('')}</span></li>`; }).join('')}</ul>
      <details><summary>Also read, but not cited</summary><ul class="plain">${data.alsoReviewed.map(s => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)}</a>${s.date ? `, ${esc(s.date.replace('Last', 'last'))}` : ''}</li>`).join('')}</ul></details></section>`;
  }
  const filters = {};
  function rows() {
    const only = filters[data.case.id];
    return F.longestGapFirst(data).filter(r => !only || r.leads.includes(only)).map(r => {
      const saved = F.latest(notes, r.id), draft = F.noteOf(notes, r.id).draft, n = F.gapMonths(data, r), last = F.latestSource(data, r);
      return `<li><a class="row" href="#/${r.id}"><span class="months"><b>${n}</b> month${n === 1 ? '' : 's'}</span><span class="what"><strong>${esc(r.title)}</strong><span>Asked to act: ${esc(F.leadText(r))}</span></span>${track(r)}
        <span class="state"><span>Latest: ${esc(short(last))}</span><b>${draft ? 'Unsaved changes' : saved ? 'Question saved' : 'Question not reviewed'}</b></span></a></li>`;
    }).join('');
  }
  const ending = () => `<section class="credit" aria-labelledby="ch"><h2 id="ch">Created by <span>Luca Barbieri</span></h2><div><p>© 2026 Luca Barbieri. Built from public documents.</p><p>You can use, change and share it, but my name, copyright line and link must stay clearly visible on screen. This is a condition of the licence.</p><p><a class="button" href="https://github.com/lucabrbi" target="_blank" rel="noopener author">github.com/lucabrbi</a></p></div></section>
      <footer class="foot"><p>Streets and water © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>. Ground height © Environment Agency copyright and/or database right 2015, all rights reserved, by way of <a href="https://registry.opendata.aws/terrain-tiles/" target="_blank" rel="noopener">Terrain Tiles</a>. Rain gauge readings from the <a href="${esc(RAIN.url)}" target="_blank" rel="noopener">Environment Agency Hydrology service</a>, used under the ${esc(RAIN.licence)}.</p><p>Independent demo. Not a council service, and not for use in an emergency.</p></footer>`;
  function queue() {
    document.title = `${data.case.title} | Flood Review Desk`;
    const leads = Object.entries(data.records.flatMap(r => r.leads).reduce((n, l) => ({ ...n, [l]: (n[l] || 0) + 1 }), {})).sort((a, b) => b[1] - a[1]), closed = data.records.filter(r => r.closure).length;
    main.innerHTML = `${hero()}
      <section class="queue" id="queue" aria-labelledby="qh">
        <h2 id="qh" tabindex="-1">How long since the last public update?</h2>
        <p class="lede">Longest gap first, counted in months from the latest source we found up to ${esc(data.case.cutoffLabel)}. A gap means we found nothing later in the sources reviewed. It does not mean nothing was done.</p>
        <div class="filter" id="filter" role="group" aria-label="Show follow-ups for"><span aria-hidden="true">Asked to act:</span><button type="button" data-lead="" aria-pressed="${!filters[data.case.id]}">Everyone (${data.records.length})</button>${leads.map(([l, n]) => `<button type="button" data-lead="${esc(l)}" aria-pressed="${filters[data.case.id] === l}">${esc(l)} (${n})</button>`).join('')}</div>
        <ul class="key" aria-hidden="true"><li><i class="rec"></i>Recommended or requested</li><li><i class="ev"></i>Other evidence</li><li><i class="gap"></i>Nothing later found</li></ul>
        <div class="chart"><div class="axis" aria-hidden="true">${axis()}</div><ol id="rows">${rows()}</ol></div>
      </section>
      ${latestNews()}
      ${streets()}
      ${rain()}
      ${shelf()}
      <section class="rules" aria-labelledby="rh"><h2 id="rh">What stops this tool overstating a claim</h2>
        <dl><div><dt>No page, no claim</dt><dd>The file will not build if a statement lacks a quote, a page or a source.</dd></div>
        <div><dt>Closed means closed</dt><dd>${closed ? `${closed} committee requests are marked complete, because a source says so in words. The recommendations behind them are not.` : 'Nothing is marked as complete unless a source says so in words. Nothing here is.'}</dd></div>
        <div><dt>Gaps stay modest</dt><dd>A gap says what we did not find, in which sources, and up to what date.</dd></div>
        <div><dt>Notes stay yours</dt><dd>Questions and notes stay in this browser. The page sends nothing anywhere.</dd></div></dl></section>
      ${ending()}`;
    $('#filter').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; filters[data.case.id] = b.dataset.lead || undefined; for (const x of $('#filter').querySelectorAll('button')) x.setAttribute('aria-pressed', x === b); $('#rows').innerHTML = rows(); say(`Showing ${ups($('#rows').children.length)}.`); });
    $('#toqueue').addEventListener('click', e => { e.preventDefault(); $('#queue').scrollIntoView({ behavior: still() ? 'auto' : 'smooth' }); $('#qh').focus({ preventScroll: true }); });
    if ($('#model')) wireModel();
  }

  // --- One record: evidence, where it sits on the page, and the officer's question ------------
  let picked = {};
  const history_ = h => { try { history.replaceState(null, '', h); } catch { /* some browsers refuse this for local files */ } };
  function pageTile(c) {
    if (!c.box) return `<div class="stage"><div class="paper web"><p>This one is a web page, so there is no page number.</p><p>Look under the heading <strong>${esc(c.section)}</strong>.</p></div></div>`;
    const [w, h] = c.pageSize, k = 1000 / w, H = h * k, [x, y, bw, bh] = c.box, pad = 9, X = x * 1000 - pad, Y = y * H - pad, BW = bw * 1000 + pad * 2, BH = bh * H + pad * 2, down = Math.round((y + bh / 2) * 100);
    const hit = ([a, b, q, t]) => { const my = (b + t / 2) / 1000 * H; return my > Y && my < Y + BH && a + q / 2 > X && a + q / 2 < X + BW; };
    const bars = pages[`${c.source}-${c.pdfPage}`].map(q => { const [a, b, q2, t] = q, th = t / 1000 * H; return `<path${hit(q) ? ' class="hit"' : ''} d="M${a} ${(b / 1000 * H + th * .2).toFixed(1)}h${Math.max(q2, 3)}v${(th * .58).toFixed(1)}h-${Math.max(q2, 3)}z"/>`; }).join('');
    return `<div class="stage${w > h ? ' wide' : ''}" style="--x:${X / 10}%;--y:${Y / H * 100}%"><div class="page"><i class="cross-x"></i><i class="cross-y"></i>
      <svg class="paper" viewBox="0 0 1000 ${H.toFixed(0)}" role="img" aria-label="The layout of page ${c.pdfPage}, without its words. The passage is about ${down}% of the way down.">
      <rect class="sheet" width="1000" height="${H.toFixed(0)}"/><rect class="mark" x="${X}" y="${Y}" width="${BW}" height="${BH}"/><g>${bars}</g></svg></div></div>`;
  }
  function passage(r) {
    const c = F.claimOf(r, picked[r.id]), s = data.sources[c.source];
    return `<h2 id="ph">Where it says this</h2>${pageTile(c)}
      <blockquote>“${esc(c.quote)}”</blockquote>
      <a class="button" href="${esc(F.pageUrl(s, c))}" target="_blank" rel="noopener">${c.pdfPage ? `Open the document at page ${c.pdfPage}` : 'Open the web page'}</a>
      <button type="button" data-copy="${c.id}">Copy quote and source</button>
      <p class="hint">The document opens on the publisher's website, so it needs the internet.</p>
      <dl class="cite"><dt>Document</dt><dd>${esc(s.title)}</dd><dt>Publisher</dt><dd>${esc(s.publisher)}${s.author ? `, written by ${esc(s.author)}` : ''}</dd>
      <dt>Date</dt><dd>${esc(s.date)}${s.dateNote ? `. ${esc(s.dateNote)}` : ''}</dd><dt>Covers</dt><dd>${esc(s.period)}</dd><dt>Find it at</dt><dd>${esc(F.pageText(c).replace(/^p\./, 'Page').replace(/^PDF p\./, 'PDF page').replace('printed p.', 'printed page').replace(/^web/, 'Web'))}, ${esc(c.section)}</dd></dl>`;
  }
  function versions(r) {
    const v = F.noteOf(notes, r.id).versions;
    if (!v.length) return '<p class="hint">No saved versions yet.</p>';
    return `<ol class="versions">${v.map((x, i) => `<li><p><strong>Version ${i + 1}</strong>, ${esc(when(x.at))}${i === v.length - 1 ? ' (current)' : ''}</p><p>${esc(x.question) || 'No question'}</p>${x.note ? `<p>Notes: ${esc(x.note)}</p>` : ''}${i === v.length - 1 ? '' : `<button type="button" data-restore="${i}">Use version ${i + 1} again</button>`}</li>`).reverse().join('')}</ol>`;
  }
  function record(r) {
    document.title = `${r.title} | Flood Review Desk`;
    picked[r.id] ||= r.recommendation;
    const n = F.noteOf(notes, r.id), f = n.draft || n.versions.at(-1) || { question: r.question, note: '', meeting: '' };
    const item = c => `<li><button type="button" class="claim" data-claim="${c.id}" aria-pressed="${picked[r.id] === c.id}"><span class="date">${esc(data.sources[c.source].date)}, ${esc(F.pageText(c))}</span><span class="says">${esc(c.says)}</span>${c.caution ? `<span class="caution">${esc(c.caution)}</span>` : ''}</button></li>`;
    const rc = F.claimOf(r, r.recommendation), later = r.claims.filter(c => c !== rc);
    const twins = Object.values(cases).filter(d => d !== data).flatMap(d => d.records.filter(x => x.theme === r.theme).map(x => ({ d, x }))), M = data.case.meetings, order = F.longestGapFirst(data), next = order[(order.indexOf(r) + 1) % order.length], gap = F.gapMonths(data, r);
    main.innerHTML = `<div class="record"><header class="head"><nav aria-label="Follow-ups"><a href="#/${data.case.id}">All ${ups(data.records.length)} in ${esc(data.case.title)}</a><a href="#/${next.id}">Next: ${esc(next.title)}</a></nav><h1 tabindex="-1">${esc(r.title)}</h1>
        <dl><div><dt>Asked to act</dt><dd>${esc(r.ownerAsWritten)}. ${esc(r.ownerNote)}</dd></div><div><dt>Council's own rating</dt><dd>${esc(r.status)}</dd></div><div><dt>Formal closure</dt><dd>${esc(F.closureText(data, r))}</dd></div></dl>
        <div class="line" aria-hidden="true">${axis()}<div id="line">${track(r, picked[r.id])}</div><p><b>${months(gap)}</b> since the latest source we found</p></div></header>
      <section class="evidence" aria-labelledby="eh"><h2 id="eh">What the sources say</h2>
        <h3>${F.originHeading(r)}</h3><ol>${item(rc)}</ol><h3>${F.evidenceHeading(r)}</h3>${later.length ? `<ol>${later.map(item).join('')}</ol>` : ''}
        <p class="nothing">${esc(F.gapText(data, r))}</p>${twins.length ? `<h3>The same topic in ${esc(twins[0].d.case.title)}</h3><ul class="twins">${twins.map(({ x }) => `<li><a href="#/${x.id}">${esc(x.title)}</a></li>`).join('')}</ul>` : ''}</section>
      <section class="passage" aria-labelledby="ph" id="passage">${passage(r)}</section>
      <section class="ask" aria-labelledby="ah"><h2 id="ah">Question for the committee</h2>
        <form id="form" novalidate><label for="question">Your question</label><textarea id="question" name="question" rows="7" maxlength="300" required aria-describedby="qerror qhint">${esc(f.question)}</textarea>
          <p class="error" id="qerror" role="alert"></p><p class="hint" id="qhint">${n.versions.length || n.draft ? 'Up to 300 characters.' : 'We drafted this from the evidence. Edit it before you use it.'}</p>
          <ul class="checks" id="checks" aria-live="polite"></ul>
          <label for="meeting">Committee and date (optional)</label><input id="meeting" name="meeting" maxlength="90" autocomplete="off" value="${esc(f.meeting)}"${M ? ' aria-describedby="mhint"' : ''}>
          ${M ? `<div class="dates">${M.dates.map(d => `<button type="button" data-meeting="${esc(`${M.committee}, ${d}`)}">${esc(d)}</button>`).join('')}</div><p class="hint" id="mhint">The next ${esc(M.committee)} meetings we found, checked on ${esc(M.checked)}. ${esc(M.note)}</p>` : ''}
          <label for="note">Notes for the brief (optional)</label><textarea id="note" name="note" rows="4" maxlength="200" aria-describedby="nhint">${esc(f.note)}</textarea>
          <p class="hint" id="nhint">These print on the brief. Leave out names, addresses and other personal details.</p><ul class="checks" id="nchecks" aria-live="polite"></ul>
          <div class="actions"><button type="submit" class="primary">Save question</button><a class="button" href="#/${r.id}/brief">Open the brief</a></div>
          <p class="hint" id="dirty">${n.draft ? 'You have unsaved changes. The brief uses the last saved version.' : ''}</p></form>
        <h3>Saved versions</h3><div id="history">${versions(r)}</div></section></div>`;

    const form = $('#form'), fields = () => Object.fromEntries(new FormData(form));
    const flag = t => { $('#qerror').textContent = t; $('#question').toggleAttribute('aria-invalid', Boolean(t)); };
    const tips = (id, a) => { const h = a.map(t => `<li>${esc(t)}</li>`).join(''); if ($(id).innerHTML !== h) $(id).innerHTML = h; }, check = () => { tips('#checks', F.checkQuestion(data, r, fields().question)); tips('#nchecks', F.personal(fields().note)); };
    check(); let pause; form.addEventListener('input', () => { clearTimeout(pause); pause = setTimeout(() => form.isConnected && check(), 500); });
    form.addEventListener('click', e => { const m = e.target.dataset?.meeting; if (!m) return; $('#meeting').value = m; form.dispatchEvent(new Event('input')); say(`Meeting set to ${m}.`); });
    $('#passage').addEventListener('click', e => { const id = e.target.dataset?.copy; if (!id) return; const c = F.claimOf(r, id), s = data.sources[c.source]; copy(`“${c.quote}” ${F.citation(data, c)}. ${F.pageUrl(s, c)}`, () => flash(e.target)); });
    form.addEventListener('input', () => { flag(''); $('#qhint').textContent = `${$('#question').value.length} of 300 characters used.`; notes = F.saveDraft(notes, r.id, fields()); if (store()) $('#dirty').textContent = 'You have unsaved changes. The brief uses the last saved version.'; });
    form.addEventListener('submit', e => { e.preventDefault();
      if (!fields().question.trim()) { flag('Enter a question before you save. Nothing was saved.'); $('#dirty').textContent = ''; $('#question').focus(); return; }
      notes = F.saveVersion(notes, r.id, fields(), new Date().toISOString());
      if (store()) { $('#dirty').textContent = 'Saved in this browser.'; say('Question saved.'); } $('#history').innerHTML = versions(r); });
    $('#history').addEventListener('click', e => { const i = e.target.dataset?.restore; if (i == null) return;
      notes = F.saveVersion(notes, r.id, F.noteOf(notes, r.id).versions[i], new Date().toISOString()); store(); record(r); $('#question').focus(); say('Earlier version restored as a new version.'); });
    $('.evidence').addEventListener('click', e => { const b = e.target.closest('[data-claim]'); if (!b) return;
      picked[r.id] = b.dataset.claim; for (const x of document.querySelectorAll('[data-claim]')) x.setAttribute('aria-pressed', x === b);
      $('#passage').innerHTML = passage(r); $('#line').innerHTML = track(r, b.dataset.claim); history_(`#/${r.id}/${b.dataset.claim}`); say(`Showing the passage from ${data.sources[F.claimOf(r, b.dataset.claim).source].short}.`);
      if (matchMedia('(max-width: 820px)').matches) $('#passage').scrollIntoView({ block: 'start' }); });
  }

  // --- The one-page brief ----------------------------------------------------------------------
  // The same timeline as the screen, with each mark numbered to match the sources below it.
  function strip(r, b) {
    const flood = new Date(`${data.case.eventDate}T12:00`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
    const used = [F.claimOf(r, r.recommendation), ...r.briefClaims.map(x => F.claimOf(r, x))], t = r.claims.map(at), X = v => 82 + (v - EVENT) / (CUT - EVENT) * 836, groups = [];
    used.map((c, i) => ({ x: X(at(c)), n: i + 1 })).sort((a, b) => a.x - b.x).forEach(q => { const g = groups.at(-1); g && q.x - g.at(-1).x < 34 ? g.push(q) : groups.push([q]); });
    const labels = groups.map(g => `<text x="${((g[0].x + g.at(-1).x) / 2).toFixed(1)}" y="11">[${g.map(q => q.n).sort().join(', ')}]</text>${g.map(q => `<circle cx="${q.x.toFixed(1)}" cy="22" r="4.500"/>`).join('')}`).join('');
    return `<svg class="strip" viewBox="0 0 1000 32" role="img" aria-label="Timeline from the flood in ${flood} to ${esc(b.cutoff)}. About ${months(F.gapMonths(data, r))} since the latest source found."><path d="M${X(EVENT)} 14v16M${X(CUT)} 14v16"/><path d="M${X(Math.min(...t)).toFixed(1)} 22H${X(Math.max(...t)).toFixed(1)}"/><path class="g" d="M${X(Math.max(...t)).toFixed(1)} 22H${X(CUT)}"/>${labels}<text x="0" y="26" class="s">${flood}</text><text x="1000" y="26" class="e">${esc(b.cutoff.replace(/^\d+ /, '').replace('December', 'Dec'))}</text></svg>`;
  }
  function sheet(r) {
    const b = F.brief(data, r.id, notes), key = `${r.id}-src`, sup = n => `<a class="ref" href="#${key}${n}" data-src="${key}${n}" aria-label="Source ${n}">[${n}]</a>`;
    const li = e => `<li><strong>${esc(e.date.replace('Last updated', 'Web page updated'))}.</strong> ${esc(e.says)} ${sup(e.ref)}${e.caution ? ` <em>${esc(e.caution)}</em>` : ''}</li>`;
    return `<article class="a4" id="sheet-${r.id}"><header><p>${esc(b.caseTitle)}${b.meeting ? `<br>For: ${esc(b.meeting)}` : ''}</p><h1 tabindex="-1">${esc(b.title)}</h1>${strip(r, b)}</header>
      <section class="q"><h2>${b.saved ? 'Question to ask' : 'Draft question, not yet reviewed by an officer'}</h2><p>${esc(b.question)}</p></section>
      <section><h2>${b.originHeading}</h2><p><strong>${esc(b.recommended.date)}.</strong> ${esc(b.recommended.says)} ${sup(1)}${b.recommended.caution ? ` <em>${esc(b.recommended.caution)}</em>` : ''}</p>
        <p><strong>Asked to act:</strong> ${esc(b.owner)}. ${esc(b.ownerNote)}<br><strong>Council's own rating:</strong> ${esc(b.status)}.</p></section>
      <section><h2>${b.evidenceHeading}</h2>${b.evidence.length ? `<ul>${b.evidence.map(li).join('')}</ul>` : ''}<p>${esc(b.gap)} ${esc(b.closure)}</p></section>
      ${b.note ? `<section><h2>Officer's notes</h2><p class="pre">${esc(b.note)}</p></section>` : ''}
      <section class="src"><h2>Where to find each passage</h2><ol>${b.sources.map(s => `<li id="${key}${s.ref}" tabindex="-1">“${esc(s.quote)}”. ${esc(s.citation)}. <a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.url)}</a></li>`).join('')}</ol></section>
      <footer>Evidence checked to ${esc(b.cutoff)}. ${esc(b.notReviewed)} Not a council document. <strong>Prepared with Flood Review Desk, created by Luca Barbieri</strong>, <a href="https://github.com/lucabrbi" target="_blank" rel="noopener author">github.com/lucabrbi</a>.</footer></article>`;
  }
  // Measures each sheet at its printed size, whatever the size of the screen. A long one gets slightly smaller type before we call it too long.
  function overflowing(sheets) {
    const box = document.createElement('div'); box.inert = true; box.setAttribute('aria-hidden', 'true'); document.body.append(box);
    const over = sheets.filter(s => { const p = s.cloneNode(true); p.classList.add('probe'); p.removeAttribute('id'); p.querySelectorAll('[id]').forEach(x => x.removeAttribute('id')); box.append(p); const long = () => p.scrollHeight > p.clientHeight + 1; if (long()) { p.classList.add('tight'); s.classList.add('tight'); } return long(); }); box.remove(); return over;
  }
  const jump = e => { const n = e.target.dataset?.src; if (!n) return; e.preventDefault(); document.getElementById(n).focus(); };
  function briefView(r) {
    document.title = `Committee brief: ${r.title}`;
    main.innerHTML = `<div class="briefing"><div class="bar"><a href="#/${r.id}">Back to the evidence</a><button type="button" class="primary" id="print">Print or save as PDF</button><button type="button" id="copytext">Copy as text</button><p id="fit" role="status"></p></div>${sheet(r)}</div>`;
    $('#print').addEventListener('click', () => print()); $('#copytext').addEventListener('click', e => copy(F.briefText(data, r.id, notes), () => flash(e.target)));
    $('.a4').addEventListener('click', jump); const over = overflowing([$('.a4')]).length > 0;
    $('#fit').textContent = over ? 'This brief runs past one page. Shorten your question or notes.' : 'Fits on one A4 page.'; $('#fit').classList.toggle('over', over);
  }

  // --- The committee pack: several briefs behind one contents page ----------------------------
  const chosen = {};
  function packView() {
    const id = data.case.id, order = F.longestGapFirst(data), saved = order.filter(r => F.latest(notes, r.id)?.question);
    chosen[id] ||= new Set((saved.length ? saved : order.slice(0, 5)).map(r => r.id)); document.title = `Committee pack: ${data.case.title}`;
    main.innerHTML = `<div class="packing"><header class="packhead"><h1 tabindex="-1">Committee pack</h1><p>Tick the follow-ups you want. You get a contents page, then one A4 brief for each. ${saved.length ? 'We ticked the ones with a saved question.' : 'You have no saved questions yet, so we ticked the five longest gaps.'}</p>
        <fieldset id="pick"><legend>${esc(data.case.title)}</legend>${order.map(r => `<label><input type="checkbox" value="${r.id}"${chosen[id].has(r.id) ? ' checked' : ''}><span>${esc(r.title)}<small>${months(F.gapMonths(data, r))}${F.latest(notes, r.id)?.question ? ', question saved' : ''}</small></span></label>`).join('')}</fieldset></header>
      <div class="briefing"><div class="bar"><a href="#/${id}">Back to the follow-ups</a><button type="button" class="primary" id="print">Print or save as PDF</button><p id="fit" role="status"></p></div><div id="sheets"></div></div></div>`;
    const draw = () => { const picks = order.filter(r => chosen[id].has(r.id)), drafts = picks.filter(r => !F.latest(notes, r.id)?.question).length;
      $('#print').disabled = !picks.length;
      // The contents run to a second page when the questions need the room, so the type never shrinks to fit.
      const lists = []; let room = 0; for (const r of picks) { const size = 1.9 + Math.ceil(F.brief(data, r.id, notes).question.length / 76); if (room < size) { lists.push([]); room = 51; } lists.at(-1).push(r); room -= size; }
      const cover = (rs, k) => `<article class="a4 cover"><header><p>${esc(data.case.title)}, ${esc(data.case.event)}</p><h1>Flood scrutiny pack${k ? ', continued' : ''}</h1>${k ? '' : `<p class="sum">${picks.length} follow-up${picks.length === 1 ? '' : 's'}, longest gap first. ${drafts ? `${drafts} question${drafts === 1 ? ' is a draft that no officer has' : 's are drafts that no officer has'} reviewed.` : 'An officer has saved every question.'}</p>`}</header>
          <table><thead><tr><th scope="col">Page</th><th scope="col">Follow-up and question</th><th scope="col">Asked to act</th><th scope="col">Months since latest source</th></tr></thead><tbody>${rs.map(r => `<tr><td>${picks.indexOf(r) + 1 + lists.length}</td><td><strong>${esc(r.title)}</strong>${esc(F.brief(data, r.id, notes).question)}</td><td>${esc(F.leadText(r))}</td><td>${F.gapMonths(data, r)}</td></tr>`).join('')}</tbody></table>
          ${k < lists.length - 1 ? '' : `<footer>A gap means that no later update was found in the sources reviewed up to ${esc(data.case.cutoffLabel)}. It does not mean that nothing was done. ${esc(data.case.notReviewed)} Not a council document. <strong>Prepared with Flood Review Desk, created by Luca Barbieri</strong>, <a href="https://github.com/lucabrbi" target="_blank" rel="noopener author">github.com/lucabrbi</a>.</footer>`}</article>`;
      $('#sheets').innerHTML = picks.length ? lists.map(cover).join('') + picks.map(sheet).join('') : '<p class="none">Tick at least one follow-up to make a pack.</p>';
      const all = [...document.querySelectorAll('#sheets .a4')], over = overflowing(all); $('#fit').classList.toggle('over', over.length > 0);
      $('#fit').textContent = !picks.length ? '' : over.length ? `Too long for one page: ${list(over.map(s => s.matches('.cover') ? 'the contents page' : s.querySelector('h1').textContent))}.` : `${all.length} A4 pages. Each brief fits on one.`; };
    draw(); $('#print').addEventListener('click', () => print()); $('#sheets').addEventListener('click', jump);
    $('#pick').addEventListener('change', e => { chosen[id][e.target.checked ? 'add' : 'delete'](e.target.value); draw(); });
  }

  // --- Both boroughs, topic by topic -----------------------------------------------------------
  function compareView() {
    document.title = 'Compare the boroughs | Flood Review Desk';
    const both = Object.values(cases), pair = both.length === 2 && cases.RBKC && cases.WCC, cell = (d, t) => { const rs = d.records.filter(r => r.theme === t); return `<td data-area-name="${esc(d.case.title)}">${rs.length ? `<ul>${rs.map(r => `<li><a href="#/${r.id}"><b>${F.gapMonths(d, r)}</b><span><strong>${esc(r.title)}</strong><small>${esc(F.claimOf(r, F.latestClaim(d, r)).says)}</small></span></a></li>`).join('')}</ul>` : '<p>No follow-up on this topic in the sources reviewed.</p>'}</td>`; };
    const themes = Object.keys(F.THEMES).sort((a, b) => both.filter(d => d.records.some(r => r.theme === b)).length - both.filter(d => d.records.some(r => r.theme === a)).length);
    main.innerHTML = `<section class="compare" aria-labelledby="cmp"><h1 id="cmp" tabindex="-1">${pair ? 'The same storm, two councils' : 'The boroughs side by side'}</h1>
      <p class="lede">${pair ? 'Kensington and Chelsea and Westminster both flooded on 12 July 2021. Each published an investigation and has reported on some of its promises since. Here they are side by side, with the latest thing we found on each.' : `${list(both.map(d => esc(d.case.title)))}, topic by topic, with the latest thing we found on each.`}</p>
      <p class="lede">This is not a ranking. The councils publish different papers, and we ${pair ? "could read more of Kensington and Chelsea's" : 'could not read the same papers for each'}. A bigger number means more months since the latest source we found. It does not mean that less was done.</p>
      <table><thead><tr><th scope="col">Topic</th>${both.map(d => `<th scope="col">${esc(d.case.title)}<small>${ups(d.records.length)}</small></th>`).join('')}</tr></thead><tbody>${themes.map(t => `<tr><th scope="row">${esc(F.THEMES[t])}</th>${both.map(d => cell(d, t)).join('')}</tr>`).join('')}</tbody></table></section>`;
  }

  // --- The story ------------------------------------------------------------------------------
  let telling = null;
  function storyView() { const m = modelOf('RBKC'); m.onread = m.onstreet = m.onframe = null; telling = globalThis.telling = Story({ main, data: cases.RBKC, S: STREETS.RBKC, RAIN, F, esc, model: m, ending, still }); }

  // --- Search ----------------------------------------------------------------------------------
  function find(text) {
    const words = text.trim().split(/\s+/).filter(Boolean), long = words.filter(w => w.length > 1).map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), re = long.length && new RegExp(`(${long.join('|')})`, 'gi');
    const mark = t => re ? t.split(re).map((x, i) => i % 2 ? `<mark>${esc(x)}</mark>` : esc(x)).join('') : esc(t);
    const hits = F.search(Object.values(cases), text), low = text.trim().toLowerCase(), roads = low.length > 2 ? Object.entries(STREETS).flatMap(([id, S]) => S.streets.filter(s => s.name.toLowerCase().includes(low)).map(s => ({ id, S, s }))).slice(0, 6) : [];
    $('#hits').innerHTML = hits.map(h => `<li><a href="#/${h.record.id}/${h.claim.id}"><span>${esc(h.case.title)}</span><strong>${mark(h.record.title)}</strong><span>${mark(h.claim.says)}</span></a></li>`).join('') +
      roads.map(({ id, S, s }) => `<li><a href="${esc(cases[id].sources[S.source].url)}#page=${s.page}" target="_blank" rel="noopener"><span>${esc(cases[id].case.title)}, street count</span><strong>${mark(s.name)}</strong><span>${s.count} properties reported flooded. Opens the council's table at page ${s.page}.</span></a></li>`).join('');
    const n = hits.length + roads.length; $('#found').textContent = !words.length ? 'Try a topic, a street, an organisation or a phrase from a report.' : n ? `${n} result${n === 1 ? '' : 's'}` : 'Nothing matches all of those words. Try fewer words.';
  }
  const openFind = () => { const d = $('#find'); if (d.open) return; d.showModal(); $('#words').select(); find($('#words').value); };

  function route(first) {
    if (/^#(main|queue)$/.test(location.hash)) { if (first !== true) return; }
    const [, id = '', view] = location.hash.split('/'), area = Object.keys(cases).sort((a, b) => b.length - a.length).find(k => id === k || id.startsWith(`${k}-`)); data = cases[area || FIRST]; span();
    const r = F.recordOf(data, id), page = id === 'compare' || told && id === 'story' ? id : view === 'pack' ? 'pack' : data.case.id;
    if (r && view && F.claimOf(r, view)) picked[id] = view;
    if ($('#find').open) $('#find').close();
    telling?.stop(); telling = null; document.body.classList.toggle('telling', page === 'story');
    for (const a of document.querySelectorAll('[data-area]')) a.dataset.area === (page === 'pack' ? data.case.id : page) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); $('#pack').href = `#/${data.case.id}/pack`;
    r ? (view === 'brief' ? briefView(r) : record(r)) : page === 'story' ? storyView() : id === 'compare' ? compareView() : view === 'pack' ? packView() : queue();
    if (first !== true) { scrollTo(0, 0); $('h1').focus({ preventScroll: true }); }
  }
  if (!told) $('[data-area="story"]').remove(); if (Object.keys(cases).length < 2) $('[data-area="compare"]').remove();
  $('#search').addEventListener('click', openFind); $('#words').addEventListener('input', e => find(e.target.value));
  $('#words').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('#hits a')?.click(); } });
  $('#find').addEventListener('keydown', e => { const step = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (!step) return; e.preventDefault(); const all = [$('#words'), ...document.querySelectorAll('#hits a')]; all[Math.max(0, Math.min(all.length - 1, all.indexOf(document.activeElement) + step))]?.focus(); });
  $('#find').addEventListener('click', e => { if (e.target === $('#find') || e.target.closest('#hits a')) $('#find').close(); });
  addEventListener('keydown', e => { if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey && !/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName)) { e.preventDefault(); openFind(); } });
  $('.skip').addEventListener('click', e => { e.preventDefault(); main.focus(); });
  $('#csv').addEventListener('click', () => { download(`flood-review-register-${data.case.title.toLowerCase().replace(/\W+/g, '-')}.csv`, 'text/csv;charset=utf-8', F.csv(data, notes)); say(`Register for ${data.case.title} downloaded.`); });
  $('#backup').addEventListener('click', () => { download('flood-review-notes.json', 'application/json', JSON.stringify(notes, null, 2)); say('Notes downloaded.'); });
  $('#restore').addEventListener('click', () => $('#file').click());
  $('#file').addEventListener('change', async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try { notes = F.mergeNotes(notes, JSON.parse(await f.text())); warn(''); store(); route(); say('Notes loaded and added to your saved versions.'); }
    catch (x) { warn(x instanceof SyntaxError ? 'That file is not a Flood Review Desk notes file.' : x.message); } });
  addEventListener('hashchange', route);
  load(); route(true);
})();
