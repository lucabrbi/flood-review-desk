// © 2026 Luca Barbieri (https://github.com/lucabrbi). SPDX-License-Identifier: CPAL-1.0. Keep this credit visible wherever this is used.
(() => {
  const F = globalThis.FRD, read = id => JSON.parse(document.getElementById(id).textContent), data = read('data'), pages = read('pages');
  const $ = s => document.querySelector(s), main = $('#main'), KEY = 'flood-review-desk.notes';
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const when = iso => new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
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

  // --- Time: every record on the same line, from the flood to the evidence cut-off -------------
  const year = s => { const [y, m = 1, d = 15] = s.split('-').map(Number); return y + (m - 1 + (d - 1) / 30.4) / 12; };
  const EVENT = year('2021-07-12'), CUT = year(data.case.cutoff), YEARS = [2022, 2023, 2024, 2025, 2026];
  const pos = t => ((t - EVENT) / (CUT - EVENT) * 100).toFixed(2), at = c => year(data.sources[c.source].sort);
  const short = s => s.date.replace('Last updated ', '');
  const months = n => `${n} month${n === 1 ? '' : 's'}`;

  function track(r, chosen) {
    const rc = F.claimOf(r, r.recommendation), t = r.claims.map(at), first = Math.min(...t), last = Math.max(...t), seen = new Set([rc.source]);
    const marks = r.claims.filter(c => !seen.has(c.source) && seen.add(c.source)), tip = c => `${data.sources[c.source].short}: ${short(data.sources[c.source])}`;
    const on = c => chosen && F.claimOf(r, chosen).source === c.source ? ' on' : '';
    return `<span class="track" aria-hidden="true">${YEARS.map(y => `<i class="yr" style="left:${pos(y)}%"></i>`).join('')}<i class="solid" style="left:${pos(first)}%;right:${100 - pos(last)}%"></i><i class="gap" style="left:${pos(last)}%"></i>` +
      marks.map(c => `<i class="ev${on(c)}" data-tip="${esc(tip(c))}" style="left:${pos(at(c))}%"></i>`).join('') + `<i class="rec${on(rc)}" data-tip="${esc(tip(rc))}" style="left:${pos(at(rc))}%"></i></span>`;
  }
  const axis = `<span class="years"><i class="end" style="left:0">Flood</i>${YEARS.map(y => `<i style="left:${pos(y)}%">${y}</i>`).join('')}<i class="end last">${esc(data.case.cutoffLabel.replace("December", "Dec"))}</i></span>`;

  // --- Opening screen: the borough's ground, the four counts, then the review queue ------------
  let model = null;
  function hero() {
    const own = data.records.find(r => r.claims.some(c => c.id === data.case.counts[0].claim)), max = 900;
    const blocks = Array.from({ length: max / 20 }, (_, i) => { const v = i * 20, half = v % 100 < 50; return `<path d="M${half ? 12 : 34} ${max - v - 10}h${half ? 30 : 30}v10h-30z"/>`; }).join('');
    const spine = Array.from({ length: max / 100 }, (_, i) => `<path d="M12 ${max - i * 100 - 50}h9v50h-9zM55 ${max - i * 100 - 100 + 10}h9v40h-9z"/>`).join('');
    return `<section class="hero" aria-labelledby="title">
      <div class="model" id="model"></div>
      <div class="intro"><p class="case">${esc(data.case.title)}, ${esc(data.case.event)}</p><h1 id="title" tabindex="-1">One flood, four published counts</h1>
        <p>Council documents give four different numbers of properties, and they do not all measure the same thing. This desk takes you from each claim to the page behind it, then to a question for committee.</p>
        <p class="go"><a class="button primary" href="#queue" id="toqueue">See the seven follow-ups</a><a class="button" href="#/${own.id}">Compare the counts</a></p></div>
      <div class="gauge" role="group" aria-label="Published counts of properties, drawn to scale"><div class="board" aria-hidden="true"><svg viewBox="0 0 76 ${max}" preserveAspectRatio="none">${blocks}${spine}</svg>${[2, 4, 6, 8].map(n => `<b style="bottom:${n * 100 / max * 100}%">${n}00</b>`).join('')}</div>
        <ul>${data.case.counts.map(n => { const s = data.sources[F.claimOf(own, n.claim).source]; return `<li style="--v:${n.value / max}"><a href="#/${own.id}/${n.claim}"><strong>${esc(n.shown)}</strong><span>${esc(n.what)}</span><span class="from">${esc(s.short)}</span></a></li>`; }).join('')}</ul></div>
      <div class="instrument"><p id="reading">Ground height, drawn 14 times taller. Not flood extent.</p><div class="turn" id="turn"><button type="button" data-turn="-.5">Turn left</button><button type="button" data-turn=".5">Turn right</button><button type="button" id="above" aria-pressed="false">View from above</button></div></div>
    </section>`;
  }
  function wireModel() {
    const still = $('#reading').textContent, first = !model;
    model ||= Relief(Object.assign(document.createElement('canvas'), { ariaHidden: 'true' }), read('relief'));
    model.canvas.setAttribute('aria-hidden', 'true'); $('#model').append(model.canvas); $('#turn').hidden = !model.is3d;
    if (!model.is3d) $('#reading').textContent = 'Borough streets. For location only, not flood extent.';
    model.onread = p => { const e = $('#reading'); if (e) e.textContent = p ? `Ground ${p.metres.toFixed(0)} m above sea level at ${p.lat.toFixed(4)}° N, ${Math.abs(p.lon).toFixed(4)}° W` : still; };
    if (first) model.intro(); else { model.above(false); }
    $('#turn').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.turn) return model.turn(Number(b.dataset.turn));
      const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); model.above(on); });
  }
  function shelf() {
    const cited = {}; for (const c of data.records.flatMap(r => r.claims)) if (c.pdfPage) (cited[c.source] ||= new Set()).add(c.pdfPage);
    const list = a => a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`, total = Object.values(data.sources).reduce((n, s) => n + (s.pages || 0), 0), used = Object.values(cited).reduce((n, s) => n + s.size, 0);
    return `<section class="shelf" aria-labelledby="sh"><h2 id="sh">${used} pages out of ${total} hold the evidence</h2><p class="lede">Each bar is one page of a council document. The tall bars are the pages this case cites. ${esc(data.case.notReviewed)}</p>
      <ul>${Object.entries(data.sources).map(([id, s]) => { const p = [...(cited[id] || [])].sort((a, b) => a - b); return `<li><p><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)}</a><span>${esc(s.date)}. ${s.pages ? `Cites page${p.length > 1 ? 's' : ''} ${list(p)} of ${s.pages}.` : 'Web page, so it has no page numbers.'}</span></p>
        <span class="spines" aria-hidden="true">${Array.from({ length: s.pages || 1 }, (_, i) => `<i${cited[id]?.has(i + 1) || !s.pages ? ' class="cited"' : ''}></i>`).join('')}</span></li>`; }).join('')}</ul>
      <details><summary>Also read, but not cited</summary><ul class="plain">${data.alsoReviewed.map(s => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)}</a>${s.date ? `, ${esc(s.date.replace('Last', 'last'))}` : ''}</li>`).join('')}</ul></details></section>`;
  }
  function queue() {
    document.title = 'Flood Review Desk';
    const rows = F.longestGapFirst(data).map(r => {
      const saved = F.latest(notes, r.id), draft = F.noteOf(notes, r.id).draft, n = F.gapMonths(data, r), last = F.latestSource(data, r);
      return `<li><a class="row" href="#/${r.id}"><span class="months"><b>${n}</b> month${n === 1 ? '' : 's'}</span><span class="what"><strong>${esc(r.title)}</strong><span>Asked to act: ${esc(F.leadText(r))}</span></span>${track(r)}
        <span class="state"><span>${r.claims.length === 1 ? 'No later update found' : `Latest: ${esc(short(last))}`}</span><b>${draft ? 'Unsaved changes' : saved ? 'Question saved' : 'Question not reviewed'}</b></span></a></li>`;
    }).join('');
    main.innerHTML = `${hero()}
      <section class="queue" id="queue" aria-labelledby="qh">
        <h2 id="qh" tabindex="-1">How long since the last public update?</h2>
        <p class="lede">Longest gap first, counted in months from the latest source we found up to ${esc(data.case.cutoffLabel)}. A gap means we found nothing later in the sources reviewed. It does not mean nothing was done.</p>
        <ul class="key" aria-hidden="true"><li><i class="rec"></i>Recommended or requested</li><li><i class="ev"></i>Other evidence</li><li><i class="gap"></i>Nothing later found</li></ul>
        <div class="chart"><div class="axis" aria-hidden="true">${axis}</div><ol>${rows}</ol></div>
      </section>
      ${shelf()}
      <section class="rules" aria-labelledby="rh"><h2 id="rh">What stops this tool overstating a claim</h2>
        <dl><div><dt>No page, no claim</dt><dd>The file will not build if a statement lacks a quote, a page or a source.</dd></div>
        <div><dt>Closed means closed</dt><dd>Nothing is marked as complete unless a source says so in words. None of the seven are.</dd></div>
        <div><dt>Gaps stay modest</dt><dd>A gap says what we did not find, in which sources, and up to what date.</dd></div>
        <div><dt>Notes stay yours</dt><dd>Questions and notes stay in this browser. The page sends nothing anywhere.</dd></div></dl></section>
      <section class="credit" aria-labelledby="ch"><h2 id="ch">Created by <span>Luca Barbieri</span></h2><div><p>© 2026 Luca Barbieri. Built from public documents.</p><p>You can use, change and share it, but my name, copyright line and link must stay clearly visible on screen. This is a condition of the licence.</p><p><a class="button" href="https://github.com/lucabrbi" target="_blank" rel="noopener author">github.com/lucabrbi</a></p></div></section>
      <footer class="foot"><p>Streets and water © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>. Ground height © Environment Agency copyright and/or database right 2015, all rights reserved, by way of <a href="https://registry.opendata.aws/terrain-tiles/" target="_blank" rel="noopener">Terrain Tiles</a>.</p><p>Independent demo. Not a council service, and not for use in an emergency.</p></footer>`;
    $('#toqueue').addEventListener('click', e => { e.preventDefault(); $('#queue').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); $('#qh').focus({ preventScroll: true }); });
    wireModel();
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
      <p class="hint">Opens the council's website, so it needs the internet.</p>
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
    const order = F.longestGapFirst(data), next = order[(order.indexOf(r) + 1) % order.length], gap = F.gapMonths(data, r);
    main.innerHTML = `<div class="record"><header class="head"><nav aria-label="Recommendations"><a href="#/">All recommendations</a><a href="#/${next.id}">Next: ${esc(next.title)}</a></nav><h1 tabindex="-1">${esc(r.title)}</h1>
        <dl><div><dt>Asked to act</dt><dd>${esc(r.ownerAsWritten)}. ${esc(r.ownerNote)}</dd></div><div><dt>Council's own rating</dt><dd>${esc(r.status)}</dd></div><div><dt>Formal closure</dt><dd>${esc(F.closureText(data, r))}</dd></div></dl>
        <div class="line" aria-hidden="true">${axis}<div id="line">${track(r, picked[r.id])}</div><p><b>${months(gap)}</b> since the latest source we found</p></div></header>
      <section class="evidence" aria-labelledby="eh"><h2 id="eh">What the sources say</h2>
        <h3>${esc(r.origin)}</h3><ol>${item(rc)}</ol><h3>${F.evidenceHeading(r)}</h3>${later.length ? `<ol>${later.map(item).join('')}</ol>` : ''}
        <p class="nothing">${esc(F.gapText(data, r))}</p></section>
      <section class="passage" aria-labelledby="ph" id="passage">${passage(r)}</section>
      <section class="ask" aria-labelledby="ah"><h2 id="ah">Question for the committee</h2>
        <form id="form" novalidate><label for="question">Your question</label><textarea id="question" name="question" rows="7" maxlength="300" required aria-describedby="qerror qhint">${esc(f.question)}</textarea>
          <p class="error" id="qerror" role="alert"></p><p class="hint" id="qhint">${n.versions.length || n.draft ? 'Up to 300 characters.' : 'We drafted this from the evidence. Edit it before you use it.'}</p>
          <label for="meeting">Committee and date (optional)</label><input id="meeting" name="meeting" maxlength="90" autocomplete="off" value="${esc(f.meeting)}">
          <label for="note">Notes for the brief (optional)</label><textarea id="note" name="note" rows="4" maxlength="200" aria-describedby="nhint">${esc(f.note)}</textarea>
          <p class="hint" id="nhint">These print on the brief. Leave out names, addresses and other personal details.</p>
          <div class="actions"><button type="submit" class="primary">Save question</button><a class="button" href="#/${r.id}/brief">Open the brief</a></div>
          <p class="hint" id="dirty">${n.draft ? 'You have unsaved changes. The brief uses the last saved version.' : ''}</p></form>
        <h3>Saved versions</h3><div id="history">${versions(r)}</div></section></div>`;

    const form = $('#form'), fields = () => Object.fromEntries(new FormData(form));
    const flag = t => { $('#qerror').textContent = t; $('#question').toggleAttribute('aria-invalid', Boolean(t)); };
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
    const used = [F.claimOf(r, r.recommendation), ...r.briefClaims.map(x => F.claimOf(r, x))], t = r.claims.map(at), X = v => 82 + (v - EVENT) / (CUT - EVENT) * 836, groups = [];
    used.map((c, i) => ({ x: X(at(c)), n: i + 1 })).sort((a, b) => a.x - b.x).forEach(q => { const g = groups.at(-1); g && q.x - g.at(-1).x < 34 ? g.push(q) : groups.push([q]); });
    const labels = groups.map(g => `<text x="${((g[0].x + g.at(-1).x) / 2).toFixed(1)}" y="11">[${g.map(q => q.n).sort().join(', ')}]</text>${g.map(q => `<circle cx="${q.x.toFixed(1)}" cy="22" r="4.500"/>`).join('')}`).join('');
    return `<svg class="strip" viewBox="0 0 1000 32" role="img" aria-label="Timeline from the flood in July 2021 to ${esc(b.cutoff)}. About ${months(F.gapMonths(data, r))} since the latest source found."><path d="M${X(EVENT)} 14v16M${X(CUT)} 14v16"/><path d="M${X(Math.min(...t)).toFixed(1)} 22H${X(Math.max(...t)).toFixed(1)}"/><path class="g" d="M${X(Math.max(...t)).toFixed(1)} 22H${X(CUT)}"/>${labels}<text x="0" y="26" class="s">July 2021</text><text x="1000" y="26" class="e">${esc(b.cutoff.replace(/^\d+ /, '').replace('December', 'Dec'))}</text></svg>`;
  }
  function briefView(r) {
    const b = F.brief(data, r.id, notes), sup = n => `<a class="ref" href="#src${n}" data-src="${n}" aria-label="Source ${n}">[${n}]</a>`;
    document.title = `Committee brief: ${r.title}`;
    const li = e => `<li><strong>${esc(e.date.replace('Last updated', 'Web page updated'))}.</strong> ${esc(e.says)} ${sup(e.ref)}${e.caution ? `<br><em>${esc(e.caution)}</em>` : ''}</li>`;
    main.innerHTML = `<div class="briefing"><div class="bar"><a href="#/${r.id}">Back to the evidence</a><button type="button" class="primary" id="print">Print or save as PDF</button><p id="fit" role="status"></p></div>
      <article class="a4" id="sheet"><header><p>${esc(b.caseTitle)}${b.meeting ? `<br>For: ${esc(b.meeting)}` : ''}</p><h1 tabindex="-1">${esc(b.title)}</h1>${strip(r, b)}</header>
      <section class="q"><h2>${b.saved ? 'Question to ask' : 'Draft question, not yet reviewed by an officer'}</h2><p>${esc(b.question)}</p></section>
      <section><h2>${b.origin.startsWith('Committee') ? 'What was requested' : 'What was recommended'}</h2><p><strong>${esc(b.recommended.date)}.</strong> ${esc(b.recommended.says)} ${sup(1)}${b.recommended.caution ? `<br><em>${esc(b.recommended.caution)}</em>` : ''}</p>
        <p><strong>Asked to act:</strong> ${esc(b.owner)}. ${esc(b.ownerNote)}<br><strong>Council's own rating:</strong> ${esc(b.status)}.</p></section>
      <section><h2>${F.evidenceHeading(r)}</h2>${b.evidence.length ? `<ul>${b.evidence.map(li).join('')}</ul>` : ''}<p>${esc(b.gap)} ${esc(b.closure)}</p></section>
      ${b.note ? `<section><h2>Officer's notes</h2><p class="pre">${esc(b.note)}</p></section>` : ''}
      <section class="src"><h2>Where to find each passage</h2><ol>${b.sources.map(s => `<li id="src${s.ref}" tabindex="-1">“${esc(s.quote)}”. ${esc(s.citation)}. <a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.url)}</a></li>`).join('')}</ol></section>
      <footer>Evidence checked to ${esc(b.cutoff)}. ${esc(b.notReviewed)} Not a council document. <strong>Prepared with Flood Review Desk, created by Luca Barbieri</strong>, <a href="https://github.com/lucabrbi" target="_blank" rel="noopener author">github.com/lucabrbi</a>.</footer></article></div>`;
    $('#print').addEventListener('click', () => print());
    $('#sheet').addEventListener('click', e => { const n = e.target.dataset?.src; if (!n) return; e.preventDefault(); $(`#src${n}`).focus(); });
    const sheet = $('#sheet'), probe = sheet.cloneNode(true); probe.className = 'a4 probe'; probe.removeAttribute('id'); probe.querySelectorAll('[id]').forEach(x => x.removeAttribute('id')); probe.setAttribute('aria-hidden', 'true'); probe.inert = true;
    document.body.append(probe); const over = probe.scrollHeight > probe.clientHeight + 1; probe.remove();
    $('#fit').textContent = over ? 'This brief runs past one page. Shorten your question or notes.' : 'Fits on one A4 page.';
    $('#fit').classList.toggle('over', over);
  }

  function route(first) {
    if (/^#(main|queue)$/.test(location.hash)) { if (first !== true) return; }
    const [, id, view] = location.hash.split('/'), r = id && F.recordOf(data, id);
    if (r && view && F.claimOf(r, view)) picked[id] = view;
    r ? (view === 'brief' ? briefView(r) : record(r)) : queue();
    if (first !== true) { scrollTo(0, 0); $('h1').focus({ preventScroll: true }); }
  }
  $('.skip').addEventListener('click', e => { e.preventDefault(); main.focus(); });
  $('#csv').addEventListener('click', () => { download('flood-review-register.csv', 'text/csv;charset=utf-8', F.csv(data, notes)); say('Register downloaded.'); });
  $('#backup').addEventListener('click', () => { download('flood-review-notes.json', 'application/json', JSON.stringify(notes, null, 2)); say('Notes downloaded.'); });
  $('#restore').addEventListener('click', () => $('#file').click());
  $('#file').addEventListener('change', async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try { notes = F.mergeNotes(notes, JSON.parse(await f.text())); warn(''); store(); route(); say('Notes loaded and added to your saved versions.'); }
    catch (x) { warn(x instanceof SyntaxError ? 'That file is not a Flood Review Desk notes file.' : x.message); } });
  addEventListener('hashchange', route);
  load(); route(true);
})();
