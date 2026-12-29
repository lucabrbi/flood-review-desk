// © 2026 Luca Barbieri (https://github.com/lucabrbi). SPDX-License-Identifier: CPAL-1.0. Keep this credit visible wherever this is used.
// Pure logic shared by the screen, the printed brief, the CSV and the tests.
// Nothing here touches the page or saved notes, so the source record stays read-only.
(() => {
  const claimOf = (rec, id) => rec.claims.find(c => c.id === id);
  const recordOf = (data, id) => data.records.find(r => r.id === id);

  const pageText = c => c.pdfPage == null ? 'web page'
    : c.printedPage == null ? `PDF p. ${c.pdfPage}`
    : String(c.pdfPage) === String(c.printedPage) ? `p. ${c.pdfPage}`
    : `PDF p. ${c.pdfPage} (printed p. ${c.printedPage})`;
  const pageUrl = (s, c, print) => ((print && s.printUrl) || s.url) + (c.pdfPage == null ? '' : `#page=${c.pdfPage}`);
  const citation = (data, c) => {
    const s = data.sources[c.source];
    const date = s.title.endsWith(s.date) ? '' : `, ${s.date.replace(/^[LU](?=ast |ndated)/, x => x.toLowerCase())}`;
    return `${s.publisher}, ${s.title}${date}, ${pageText(c)}, ${c.section}`;
  };
  const gapText = (data, rec) =>
    `No later update found in the sources reviewed through ${data.case.cutoffLabel} on ${rec.gapTopic}.`;
  // A closed request is not a finished recommendation, so the text always says what the closure covers.
  const closureText = (data, rec, ref) => rec.closure
    ? `The committee's request is marked "${rec.closure.quote}" (${ref ? `see source ${ref}` : citation(data, rec.closure)}). ${rec.closure.covers}`
    : 'No source reviewed records this as formally closed.';
  const evidenceHeading = rec => /^(Committee request|Investigation finding)/.test(rec.origin) ? 'What the documents say' : 'Later evidence';
  const originHeading = rec => rec.origin.startsWith('Committee request') ? 'What was requested' : rec.origin.startsWith('Committee priority') ? 'What was agreed'
    : rec.origin === 'Investigation finding' ? 'What was found' : /action$/.test(rec.origin) ? 'What was planned' : 'What was recommended';
  const THEMES = { counts: 'Counting flooded homes', warning: 'Flood warnings', plan: 'Emergency plans', reporting: 'Reporting a flood', gullies: 'Road drains', suds: 'Drainage that slows the rain',
    homes: 'Protecting homes', utility: 'Thames Water', rain: 'Rain gauges', mapping: 'Maps and models', community: 'Community groups', scrutiny: 'Public scrutiny' };
  const leadText = rec => rec.leads.length ? rec.leads.join(', ') : 'Not stated';

  // The newest source behind a record, and how many calendar months had passed by the evidence cut-off.
  const latestSource = (data, rec) => rec.claims.map(c => data.sources[c.source]).sort((a, b) => a.sort.localeCompare(b.sort)).at(-1);
  const latestClaim = (data, rec) => { const rest = rec.claims.filter(c => c.id !== rec.recommendation); return [...(rest.length ? rest : rec.claims)].reduce((a, c) => data.sources[c.source].sort >= data.sources[a.source].sort ? c : a).id; };
  const gapMonths = (data, rec) => { const n = s => { const [y, m] = s.split('-').map(Number); return y * 12 + m; }; return n(data.case.cutoff) - n(latestSource(data, rec).sort); };
  const longestGapFirst = data => [...data.records].sort((a, b) => gapMonths(data, b) - gapMonths(data, a) || a.id.localeCompare(b.id));

  // Refuses any record that could put an uncited or over-stated claim in front of a committee.
  function validate(data) {
    const errors = [], ids = new Set();
    const bad = (where, what) => errors.push(`${where}: ${what}`);
    for (const [id, s] of Object.entries(data.sources))
      for (const k of ['publisher', 'title', 'date', 'sort', 'period', 'url']) if (!s[k]) bad(id, `source has no ${k}`);
    for (const k of ['id', 'title', 'event', 'heading', 'intro', 'cutoffLabel']) if (!data.case[k]) bad(data.case.id || 'case', `case has no ${k}`);
    for (const k of ['eventDate', 'cutoff']) if (!/^\d{4}-\d\d-\d\d$/.test(data.case[k] || '')) bad(data.case.id, `case needs ${k} written as YYYY-MM-DD`);
    // The starter file marks every gap with TODO, so a half-finished borough cannot be published by accident.
    (function look(v, where) { if (typeof v === 'string') { if (v.includes('TODO')) bad(where, `still says ${v}`); } else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) look(x, x?.id || (Array.isArray(v) ? where : `${where} ${k}`)); })(data, data.case.id);
    for (const r of data.records) {
      if (!claimOf(r, r.recommendation)) bad(r.id, 'recommendation has no claim');
      if (!Array.isArray(r.leads) || !r.ownerAsWritten) bad(r.id, 'lead must be recorded, or marked Not stated');
      if (!r.gapTopic || !r.question || !r.status) bad(r.id, 'needs a gap, a draft question and a status');
      if (!THEMES[r.theme]) bad(r.id, 'needs a theme');
      if (!r.id.startsWith(`${data.case.id}-`)) bad(r.id, 'record ID must start with its case ID');
      if (r.question.length > 300) bad(r.id, 'question must fit the 300-character box');
      if (r.closure && !r.closure.covers) bad(r.id, 'closure must say what it covers');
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

  // --- Finding things, and checking a question before it goes in front of a committee ----------
  const fold = t => String(t ?? '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[‘’]/g, "'");
  // Every word must match somewhere in the record. The best passage is the one with most of the words.
  function search(cases, text, limit = 40) {
    const words = fold(text).split(/[^a-z0-9£.'-]+/).filter(Boolean); if (!words.length) return [];
    const hits = [];
    for (const data of cases) for (const r of data.records) {
      const title = fold(`${r.id} ${r.title} ${THEMES[r.theme]} ${r.ownerAsWritten}`), whole = fold(`${title} ${r.question} ${r.gapTopic} ${r.status}`);
      const claims = r.claims.map(c => ({ c, t: fold(`${c.says} ${c.quote} ${c.caution} ${c.section} ${data.sources[c.source].title} ${data.sources[c.source].short}`) }));
      if (!words.every(w => whole.includes(w) || claims.some(x => x.t.includes(w)))) continue;
      const best = claims.map(x => ({ c: x.c, n: words.filter(w => x.t.includes(w)).length })).sort((a, b) => b.n - a.n)[0];
      hits.push({ case: data.case, record: r, claim: best.n ? best.c : claimOf(r, r.recommendation), score: words.filter(w => title.includes(w)).length * 3 + best.n });
    }
    return hits.sort((a, b) => b.score - a.score || a.record.id.localeCompare(b.record.id)).slice(0, limit);
  }

  const PERSONAL = [[/[^\s@]+@[^\s@]+\.[a-z]{2,}/i, 'an email address'], [/(?:\+44|\b0)[\d\s()-]{9,13}\d\b/, 'a phone number'], [/\b[A-Z]{1,2}\d[A-Z\d]? ?\d[A-Z]{2}\b/i, 'a full postcode'],
    [/\b\d{1,3}[a-z]? (?:[A-Z][\w']+ ){1,3}(?:Road|Street|Avenue|Gardens|Walk|Terrace|Square|Crescent|Close|Court|Lane|Mews|Place)\b/, 'a home address']];
  const personal = text => PERSONAL.filter(([re]) => re.test(text || '')).map(([, what]) => `This looks like ${what}. Leave out personal details.`);
  const STRONG = ['failed', 'failure', 'refused', 'ignored', 'neglected', 'negligent', 'illegal', 'unlawful', 'breached', 'broke the law', 'covered up', 'hidden', 'lied', 'proves', 'proven', 'nothing has been done', 'no action'];
  // Advice only. It never blocks a save, and it only knows what is in this record.
  function checkQuestion(data, rec, text) {
    const t = String(text || '').trim(), out = []; if (!t) return out;
    const known = fold([rec.title, rec.question, rec.recommendation, rec.gapTopic, rec.status, rec.ownerAsWritten, rec.ownerNote, data.case.event, data.case.cutoffLabel, ...(data.case.meetings?.dates || []),
      ...rec.claims.flatMap(c => [c.says, c.quote, c.caution, c.section, data.sources[c.source].title, data.sources[c.source].date, data.sources[c.source].period])].join(' ')).replace(/(\d),(?=\d{3})/g, '$1');
    const nums = [...new Set((PERSONAL.reduce((q, [re]) => q.replace(new RegExp(re, re.flags + 'g'), ' '), t).replace(/(\d),(?=\d{3})/g, '$1').match(/\d+(?:\.\d+)?/g) || []))].filter(n => !new RegExp(`(^|[^\\d.])${n.replace('.', '\\.')}(?!\\d)`).test(known));
    if (nums.length) out.push(`${nums.join(' and ')} ${nums.length > 1 ? 'are' : 'is'} not in this record's evidence. Check the figure, or cite where it comes from.`);
    const strong = STRONG.filter(w => new RegExp(`\\b${w}\\b`, 'i').test(t));
    if (strong.length) out.push(`"${strong[0]}" goes further than the sources do. A gap only means that we found no later update.`);
    if (!t.includes('?')) out.push('There is no question mark yet. Ask for one thing the committee can get an answer to.');
    if ((t.match(/\?/g) || []).length > 2) out.push('This asks several things at once. The first may be the only one that gets answered.');
    return out.concat(personal(t));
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
      origin: rec.origin, originHeading: originHeading(rec), evidenceHeading: evidenceHeading(rec), recommended: line(rc), owner: rec.ownerAsWritten, ownerNote: rec.ownerNote, status: rec.status,
      evidence: used.slice(1).map(line), gap: gapText(data, rec), closure: closureText(data, rec, used.findIndex(c => c.source === rec.closure?.source && c.pdfPage === rec.closure?.pdfPage) + 1),
      cutoff: data.case.cutoffLabel, notReviewed: data.case.notReviewed,
      sources: used.map(c => ({ ref: ref(c), quote: c.quote, citation: citation(data, c), url: pageUrl(data.sources[c.source], c, true) })),
    };
  }

  // The same brief as plain words, for pasting into an email or a committee paper.
  function briefText(data, id, notes) {
    const b = brief(data, id, notes), full = l => `${l.date}. ${l.says}${l.caution ? ` ${l.caution}` : ''} [${l.ref}]`;
    return [b.title, b.caseTitle, b.meeting && `For: ${b.meeting}`, '', b.saved ? 'Question to ask' : 'Draft question, not yet reviewed by an officer', b.question, '',
      b.originHeading, full(b.recommended), `Asked to act: ${b.owner}. ${b.ownerNote}`, `Council's own rating: ${b.status}.`, '',
      b.evidenceHeading, ...b.evidence.map(l => `- ${full(l)}`), `${b.gap} ${b.closure}`, ...(b.note ? ['', "Officer's notes", b.note] : []), '',
      'Where to find each passage', ...b.sources.map(s => `[${s.ref}] "${s.quote}". ${s.citation}. ${s.url}`), '',
      `Evidence checked to ${b.cutoff}. ${b.notReviewed} Not a council document.`, 'Prepared with Flood Review Desk, created by Luca Barbieri, https://github.com/lucabrbi', ''].filter(x => x !== false && x != null && x !== undefined).join('\n').replace(/\n{3,}/g, '\n\n');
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

  // --- Open data: the same records as plain tables, one row for each thing -----------------------
  const table = rows => rows.map(r => r.map(v => v == null || v === '' ? '' : typeof v === 'number' ? v : cell(v)).join(',')).join('\n') + '\n';
  function openData(cases, streets) {
    const each = f => cases.flatMap(d => f(d));
    return {
      'follow-ups': table([['id', 'borough', 'flood', 'title', 'topic', 'origin', 'asked_to_act', 'asked_to_act_as_written', 'council_rating', 'first_source_date', 'latest_source_date', 'latest_source', 'months_since_latest_source', 'formal_closure', 'not_found', 'draft_question', 'evidence_cutoff'],
        ...each(d => d.records.map(r => { const s = latestSource(d, r); return [r.id, d.case.title, d.case.event, r.title, THEMES[r.theme], r.origin, r.leads.join('; ') || 'Not stated', r.ownerAsWritten, r.status, r.claims.map(c => d.sources[c.source].sort).sort()[0], s.sort, s.title, gapMonths(d, r), closureText(d, r), gapText(d, r), r.question, d.case.cutoff]; }))]),
      evidence: table([['id', 'follow_up', 'borough', 'says', 'caution', 'quote', 'publisher', 'document', 'document_date', 'period', 'pdf_page', 'printed_page', 'section', 'link'],
        ...each(d => d.records.flatMap(r => r.claims.map(c => { const s = d.sources[c.source]; return [c.id, r.id, d.case.title, c.says, c.caution, c.quote, s.publisher, s.title, s.date, s.period, c.pdfPage, c.printedPage, c.section, pageUrl(s, c)]; })))]),
      'flooded-streets': table([['borough', 'street', 'properties_reported_flooded', 'document', 'pdf_page', 'link'],
        ...each(d => { const S = streets[d.case.id], s = S && d.sources[S.source]; return S ? S.streets.map(x => [d.case.title, x.name, x.count, s.title, x.page, `${s.url}#page=${x.page}`]) : []; })]),
    };
  }

  globalThis.FRD = { openData, claimOf, recordOf, pageText, pageUrl, citation, gapText, closureText, evidenceHeading, originHeading, THEMES, search, checkQuestion, personal, briefText, leadText, latestSource, latestClaim, gapMonths, longestGapFirst, validate, emptyNotes, noteOf, latest, saveDraft, saveVersion, mergeNotes, brief, csv, COLUMNS };
})();
