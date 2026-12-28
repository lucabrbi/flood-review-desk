// © 2026 Luca Barbieri (https://github.com/lucabrbi). SPDX-License-Identifier: CPAL-1.0. Keep this credit visible wherever this is used.
// Pure logic shared by the screen, the printed brief, the CSV and the tests.
// Nothing here touches the page or saved notes, so the source record stays read-only.
(() => {
  const claimOf = (rec, id) => rec.claims.find(c => c.id === id);
  const recordOf = (data, id) => data.records.find(r => r.id === id);

  const pageText = c => c.pdfPage == null ? 'web page'
    : String(c.pdfPage) === String(c.printedPage) ? `p. ${c.pdfPage}`
    : `PDF p. ${c.pdfPage} (printed p. ${c.printedPage})`;
  const pageUrl = (s, c, print) => ((print && s.printUrl) || s.url) + (c.pdfPage == null ? '' : `#page=${c.pdfPage}`);
  const citation = (data, c) => {
    const s = data.sources[c.source];
    const date = s.title.endsWith(s.date) ? '' : `, ${s.date.replace(/^L/, 'l')}`;
    return `${s.publisher}, ${s.title}${date}, ${pageText(c)}, ${c.section}`;
  };
  const gapText = (data, rec) =>
    `No later update found in the sources reviewed through ${data.case.cutoffLabel} on ${rec.gapTopic}.`;
  const closureText = (data, rec) => rec.closure
    ? `Recorded as closed: "${rec.closure.quote}" (${citation(data, rec.closure)}).`
    : 'No source reviewed records this as formally closed.';
  const evidenceHeading = rec => rec.origin.startsWith('Committee') ? 'What the documents say' : 'Later evidence';
  const leadText = rec => rec.leads.length ? rec.leads.join(', ') : 'Not stated';

  // The newest source behind a record, and how many calendar months had passed by the evidence cut-off.
  const latestSource = (data, rec) => rec.claims.map(c => data.sources[c.source]).sort((a, b) => a.sort.localeCompare(b.sort)).at(-1);
  const gapMonths = (data, rec) => { const n = s => { const [y, m] = s.split('-').map(Number); return y * 12 + m; }; return n(data.case.cutoff) - n(latestSource(data, rec).sort); };
  const longestGapFirst = data => [...data.records].sort((a, b) => gapMonths(data, b) - gapMonths(data, a) || a.id.localeCompare(b.id));

  // Refuses any record that could put an uncited or over-stated claim in front of a committee.
  function validate(data) {
    const errors = [], ids = new Set();
    const bad = (where, what) => errors.push(`${where}: ${what}`);
    for (const [id, s] of Object.entries(data.sources))
      for (const k of ['publisher', 'title', 'date', 'sort', 'period', 'url']) if (!s[k]) bad(id, `source has no ${k}`);
    for (const r of data.records) {
      if (!claimOf(r, r.recommendation)) bad(r.id, 'recommendation has no claim');
      if (!Array.isArray(r.leads) || !r.ownerAsWritten) bad(r.id, 'lead must be recorded, or marked Not stated');
      if (!r.gapTopic || !r.question || !r.status) bad(r.id, 'needs a gap, a draft question and a status');
      if (r.closure !== null && !(r.closure?.quote && r.closure.section && data.sources[r.closure.source] && /clos|complet|discharg/i.test(r.closure.quote)))
        bad(r.id, 'closure needs a source passage that explicitly says so');
      for (const b of r.briefClaims) if (!claimOf(r, b)) bad(r.id, `brief uses unknown claim ${b}`);
      for (const c of r.claims) {
        if (ids.has(c.id)) bad(c.id, 'duplicate claim'); ids.add(c.id);
        const s = data.sources[c.source];
        if (!s) { bad(c.id, 'unknown source'); continue; }
        if (!c.quote || !c.says || !c.section) bad(c.id, 'needs a quote, a plain statement and a section');
        if (c.quote && c.quote.split(/\s+/).length >= 15) bad(c.id, 'quote must stay under 15 words');
        if (s.pages && !(c.pdfPage >= 1 && c.pdfPage <= s.pages)) bad(c.id, 'page is outside the document');
      }
    }
    for (const n of data.case.counts || []) {
      const c = data.records.flatMap(r => r.claims).find(x => x.id === n.claim);
      if (!c) bad(n.claim, 'count has no claim behind it');
      else if (!c.quote.includes(String(n.value)) || !n.shown.includes(String(n.value))) bad(n.claim, 'count does not match its quote');
    }
    return errors;
  }

  // --- Officer notes: stored apart from the evidence, every save kept as a version -------------
  const emptyNotes = () => ({ version: 1, records: {} });
  const noteOf = (notes, id) => notes.records[id] || { draft: null, versions: [] };
  const latest = (notes, id) => noteOf(notes, id).versions.at(-1) || null;
  const FIELDS = ['question', 'note', 'meeting'];
  const clean = f => Object.fromEntries(FIELDS.map(k => [k, String(f?.[k] ?? '').trim()]));
  const put = (notes, id, n) => ({ ...notes, records: { ...notes.records, [id]: n } });

  const saveDraft = (notes, id, f) => put(notes, id, { ...noteOf(notes, id), draft: Object.fromEntries(FIELDS.map(k => [k, String(f[k] ?? '')])) });
  function saveVersion(notes, id, fields, at) {
    const n = noteOf(notes, id), next = clean(fields), last = n.versions.at(-1);
    if (last && FIELDS.every(k => last[k] === next[k])) return put(notes, id, { ...n, draft: null });
    return put(notes, id, { draft: null, versions: [...n.versions, { at, ...next }] });
  }
  function mergeNotes(a, b) {
    if (b?.version !== 1 || typeof b.records !== 'object' || !b.records) throw new Error('This is not a Flood Review Desk notes file.');
    let out = a;
    for (const [id, n] of Object.entries(b.records)) {
      if (!Array.isArray(n?.versions)) throw new Error('This notes file is damaged.');
      const mine = noteOf(out, id), all = [...mine.versions];
      for (const v of n.versions) {
        if (!v || Number.isNaN(Date.parse(v.at))) throw new Error('This notes file is damaged.');
        const w = { at: v.at, ...clean(v) };
        if (!all.some(x => x.at === w.at && FIELDS.every(k => x[k] === w[k]))) all.push(w);
      }
      out = put(out, id, { draft: mine.draft, versions: all.sort((x, y) => x.at.localeCompare(y.at)) });
    }
    return out;
  }

  // --- One-page brief --------------------------------------------------------------------------
  function brief(data, id, notes) {
    const rec = recordOf(data, id), saved = latest(notes, id), rc = claimOf(rec, rec.recommendation);
    const used = [rc, ...rec.briefClaims.map(x => claimOf(rec, x))];
    const ref = c => used.indexOf(c) + 1;
    const line = c => ({ ref: ref(c), date: data.sources[c.source].date, says: c.says, caution: c.caution });
    return {
      id, title: rec.title, caseTitle: `${data.case.title}: ${data.case.event}`, meeting: saved?.meeting || '',
      question: saved?.question || rec.question, saved: Boolean(saved?.question), note: saved?.note || '',
      origin: rec.origin, recommended: line(rc), owner: rec.ownerAsWritten, ownerNote: rec.ownerNote, status: rec.status,
      evidence: used.slice(1).map(line), gap: gapText(data, rec), closure: closureText(data, rec),
      cutoff: data.case.cutoffLabel, notReviewed: data.case.notReviewed,
      sources: used.map(c => ({ ref: ref(c), quote: c.quote, citation: citation(data, c), url: pageUrl(data.sources[c.source], c, true) })),
    };
  }

  // --- CSV: the first six columns match the committee's published action tracker ---------------
  const COLUMNS = ['Select Committee Meeting', 'Agenda Item', 'Action/Request for Information', 'Responsible Lead', 'Status', 'Update/Response',
    'Record ID', 'Origin', 'Source Passages', 'Source Links', 'Not Found', 'Formal Closure', 'Evidence Cut-off', 'Officer Question', 'Question Status', 'Officer Notes', 'Last Saved'];
  const cell = v => { let s = String(v ?? ''); if (/^\s*[=+\-@\t\r]/.test(s)) s = `'${s}`; return `"${s.replace(/"/g, '""')}"`; };
  function csv(data, notes) {
    const rows = data.records.map(r => {
      const saved = latest(notes, r.id), rc = claimOf(r, r.recommendation), later = r.claims.filter(c => c !== rc);
      const full = c => `${data.sources[c.source].date}: ${c.says}${c.caution ? ` Note: ${c.caution}` : ''} [${data.sources[c.source].short}, ${pageText(c)}]`;
      return [saved?.meeting || '', `${data.case.title}: ${data.case.event}`, `${r.title}. ${rc.says}${rc.caution ? ` Note: ${rc.caution}` : ''}`, r.ownerAsWritten, r.status,
        later.map(full).join('\n') || gapText(data, r), r.id, r.origin,
        r.claims.map(c => `"${c.quote}" ${citation(data, c)}`).join('\n'), r.claims.map(c => pageUrl(data.sources[c.source], c)).join('\n'),
        gapText(data, r), closureText(data, r), data.case.cutoffLabel, saved?.question || r.question,
        saved?.question ? 'Saved by officer' : 'Draft, not reviewed', saved?.note || '', saved?.at || ''];
    });
    return '\ufeff' + [COLUMNS, ...rows].map(r => r.map(cell).join(',')).join('\r\n') + '\r\n';
  }

  globalThis.FRD = { claimOf, recordOf, pageText, pageUrl, citation, gapText, closureText, evidenceHeading, leadText, latestSource, gapMonths, longestGapFirst, validate, emptyNotes, noteOf, latest, saveDraft, saveVersion, mergeNotes, brief, csv, COLUMNS };
})();
