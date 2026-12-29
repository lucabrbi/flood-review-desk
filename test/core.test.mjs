// © 2026 Luca Barbieri (https://github.com/lucabrbi). SPDX-License-Identifier: CPAL-1.0. Keep this credit visible wherever this is used.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import '../src/core.js';
const F = globalThis.FRD;
const json = f => JSON.parse(readFileSync(new URL(`../data/${f}.json`, import.meta.url), 'utf8'));
const data = json('rbkc'), wcc = json('westminster'), both = [data, wcc];
const copy = () => structuredClone(data);

function parseCsv(t) { const rows = [[]]; let q = false, c = ''; t = t.replace(/^\ufeff/, '');
  for (let i = 0; i < t.length; i++) { const x = t[i];
    if (q) { if (x === '"' && t[i + 1] === '"') { c += '"'; i++; } else if (x === '"') q = false; else c += x; }
    else if (x === '"') q = true; else if (x === ',') { rows.at(-1).push(c); c = ''; }
    else if (x === '\r' && t[i + 1] === '\n') { rows.at(-1).push(c); c = ''; i++; if (i < t.length - 1) rows.push([]); } else c += x; }
  return rows; }
const table = notes => { const [h, ...r] = parseCsv(F.csv(data, notes)); return r.map(x => Object.fromEntries(h.map((k, i) => [k, x[i]]))); };

test('the open tables hold every follow-up, passage and street, and cannot run as a formula', () => {
  const streets = { RBKC: json('streets-rbkc'), WCC: json('streets-westminster') }, t = F.openData(both, streets), rows = k => parseCsv(t[k].replace(/\n/g, '\r\n'));
  assert.equal(rows('follow-ups').length - 1, both.reduce((n, d) => n + d.records.length, 0)); assert.equal(rows('evidence').length - 1, both.reduce((n, d) => n + d.records.flatMap(r => r.claims).length, 0));
  assert.equal(rows('flooded-streets').length - 1, streets.RBKC.streets.length + streets.WCC.streets.length); assert.ok(rows('flooded-streets').slice(1).every(r => Number(r[2]) >= 5));
  for (const k of Object.keys(t)) { const [h, ...r] = rows(k); assert.ok(r.every(x => x.length === h.length), k); assert.equal(readFileSync(new URL(`../data/open/${k}.csv`, import.meta.url), 'utf8'), t[k], `${k}.csv is out of date. Run node build.mjs`); }
  const d = copy(); d.records[0].title = '=1+1'; assert.match(F.openData([d], {})['follow-ups'], /"'=1\+1"/);
});
test('a borough with a gap still marked TODO is refused, wherever the gap is', () => {
  for (const spoil of [d => { d.case.intro = 'TODO: write this'; }, d => { d.sources.S19.title = 'TODO'; }, d => { d.records[3].claims[1].caution = 'TODO'; }]) { const d = copy(); spoil(d); assert.match(F.validate(d).join(), /still says TODO/); }
  const d = copy(); d.case.eventDate = 'July 2021'; assert.match(F.validate(d).join(), /eventDate written as YYYY-MM-DD/);
});

test('every published record passes the evidence rules', () => { for (const d of both) assert.deepEqual(F.validate(d), []); });

test('an unsupported closure claim is refused', () => {
  const d = copy(); d.records[0].closure = { source: 'AR26', section: '2.1', pdfPage: 3, printedPage: '3', quote: 'adopted a new Multi-Agency Flood Plan' };
  assert.match(F.validate(d).join(), /closure needs a source passage/);
});
test('a claim without a page inside the document, or without a quote, is refused', () => {
  const d = copy(); d.records[0].claims[1].pdfPage = 99; d.records[0].claims[2].quote = '';
  const e = F.validate(d).join(); assert.match(e, /outside the document/); assert.match(e, /needs a quote/);
});

test('the three-alert figure keeps its meaning in the record, brief and CSV', () => {
  const rec = F.recordOf(data, 'RBKC-01'), screen = F.claimOf(rec, 'AR25-three');
  const b = F.brief(data, 'RBKC-01', F.emptyNotes()), row = table(F.emptyNotes())[0];
  const inBrief = b.evidence.find(e => /three occasions/.test(e.says));
  for (const text of [`${screen.says} ${screen.caution}`, `${inBrief.says} ${inBrief.caution}`, row['Update/Response']]) {
    assert.match(text, /internal alerts on three occasions/);
    assert.match(text, /28 April, 1 August and 1 October 2024/);
    assert.match(text, /occasions, not messages/);
    assert.match(text, /does not say who received/);
  }
  assert.match(b.sources[inBrief.ref - 1].citation, /Annual Review 2025, February 2025, p\. 8/);
  assert.match(row['Source Links'], /annual-review-2025#page=8/);
  assert.match(row['Source Passages'], /three occasions over the last 12 months/);
});

test('shared leads and missing leads survive into the brief and CSV', () => {
  const rows = table(F.emptyNotes());
  assert.equal(rows[3]['Responsible Lead'], 'RBKC, Thames Water and wider London Boroughs');
  assert.equal(F.brief(data, 'RBKC-04', F.emptyNotes()).owner, 'RBKC, Thames Water and wider London Boroughs');
  assert.equal(rows[1]['Responsible Lead'], 'Not stated');
});
test('dates keep the precision the source gives', () => {
  assert.equal(data.sources.S19.date, 'June 2022'); assert.equal(data.sources.ESC25.date, '23 October 2025');
});
test('gaps use the agreed wording, and only a committee request can be marked complete', () => {
  for (const d of both) for (const r of d.records) {
    assert.match(F.gapText(d, r), /^No later update found in the sources reviewed through 29 December 2026/);
    if (!r.closure) assert.equal(F.closureText(d, r), 'No source reviewed records this as formally closed.');
    else assert.match(F.closureText(d, r), /^The committee's request is marked "Complete \(green\)" \(.+\)\. That (closes|covers) .+\. (It does not|The recommendation also)/i);
  }
  assert.deepEqual(both.flatMap(d => d.records.filter(r => r.closure).map(r => r.id)), ['RBKC-07', 'RBKC-19', 'RBKC-20']);
});
test('a closure that does not say what it covers is refused', () => {
  const d = copy(); delete F.recordOf(d, 'RBKC-07').closure.covers; assert.match(F.validate(d).join(), /closure must say what it covers/);
});
test('Westminster keeps 12 July and 25 July apart', () => {
  const [one, two] = ['WCC-01', 'WCC-02'].map(id => F.recordOf(wcc, id)); assert.match(one.title, /12 July/); assert.match(two.title, /25 July/);
  assert.deepEqual(wcc.case.counts.map(n => n.day), ['12 July', '12 July', '25 July', '25 July']);
  for (const n of wcc.case.counts) assert.equal(n.day === '12 July' ? one : two, wcc.records.find(r => F.claimOf(r, n.claim)), `${n.shown} sits in the wrong flood`);
});
test('the street tables keep both the printed total and our own sum, and name no small street', () => {
  for (const [f, sum, stated] of [['rbkc', 783, null], ['westminster', 261, 254]]) { const s = json(`streets-${f}`); assert.equal(s.total, sum); assert.equal(s.stated, stated);
    assert.ok(s.streets.every(x => x.count >= s.smallest && x.name && x.page)); assert.equal(s.streets.length + s.smaller, s.rows); }
});
test('rain totals match Table 7-1 of the investigation', () => {
  const sum = (st, a, b) => json('rainfall').series.find(s => s.station === st && s.day === '2021-07-12').mm.slice(a, b).reduce((x, y) => x + y, 0).toFixed(1);
  assert.equal(sum('holland', 60, 66), '16.0'); assert.equal(sum('putney', 60, 66), '37.4');
});

test('search needs every word, covers both boroughs and points at the passage', () => {
  const ids = q => F.search(both, q).map(h => h.record.id);
  assert.ok(ids('rain gauge').includes('RBKC-13') && ids('rain gauge').includes('WCC-03')); assert.deepEqual(ids('gauge zebra'), []); assert.deepEqual(ids('   '), []);
  assert.equal(F.search(both, 'three occasions')[0].claim.id, 'AR25-three');
});
test('every question we drafted passes our own question check', () => {
  for (const d of both) for (const r of d.records) assert.deepEqual(F.checkQuestion(d, r, r.question), [], r.id);
});
test('the question check catches new figures, strong words, missing questions and personal details', () => {
  const r = F.recordOf(data, 'RBKC-07'), tips = t => F.checkQuestion(data, r, t).join(' ');
  assert.match(tips('Why were 912 homes flooded?'), /^912 is not in this record/); assert.equal(tips('Which is right, 340 or 785?'), ''); assert.equal(tips(''), '');
  assert.match(tips('Why has the council failed?'), /goes further than the sources/); assert.match(tips('Explain the counts.'), /no question mark/); assert.match(tips('Who? When? Why?'), /several things/);
  assert.match(tips('Can someone@example.org explain?'), /email address/); assert.match(tips('Can we ring 020 7946 0000?'), /phone number/); assert.match(tips('What about SW1A 1AA?'), /full postcode/); assert.match(tips('What about 12 Example Road?'), /home address/);
});
test('the copied brief carries the question, every source and the credit', () => {
  for (const d of both) for (const r of d.records) { const t = F.briefText(d, r.id, F.emptyNotes()), b = F.brief(d, r.id, F.emptyNotes());
    assert.ok(t.includes(b.question) && b.sources.every(s => t.includes(s.url) && t.includes(s.quote)) && t.includes('created by Luca Barbieri') && t.includes(b.closure), r.id); assert.ok(!/undefined|null/.test(t), r.id); }
});

test('CSV opens with the committee tracker columns and has one row per record', () => {
  assert.deepEqual(F.COLUMNS.slice(0, 6), ['Select Committee Meeting', 'Agenda Item', 'Action/Request for Information', 'Responsible Lead', 'Status', 'Update/Response']);
  const all = parseCsv(F.csv(data, F.emptyNotes())); assert.equal(all.length, data.records.length + 1);
  for (const r of all) assert.equal(r.length, F.COLUMNS.length);
});
test('officer text survives CSV quoting and cannot run as a formula', () => {
  const n = F.saveVersion(F.emptyNotes(), 'RBKC-01', { question: '=HYPERLINK("x")', note: 'Line one,\nsaid "two"', meeting: '4 February 2026' }, '2026-12-28T10:00:00.000Z');
  const row = table(n)[0];
  assert.equal(row['Officer Question'], `'=HYPERLINK("x")`); assert.equal(row['Officer Notes'], 'Line one,\nsaid "two"');
});

test('saving keeps every version and never changes the source record', () => {
  const before = JSON.stringify(data); let n = F.emptyNotes();
  n = F.saveVersion(n, 'RBKC-01', { question: 'One' }, '2026-12-28T10:00:00.000Z');
  n = F.saveVersion(n, 'RBKC-01', { question: 'Two' }, '2026-12-28T10:01:00.000Z');
  n = F.saveVersion(n, 'RBKC-01', { question: 'Two' }, '2026-12-28T10:02:00.000Z');
  assert.deepEqual(F.noteOf(n, 'RBKC-01').versions.map(v => v.question), ['One', 'Two']);
  assert.equal(F.brief(data, 'RBKC-01', n).question, 'Two'); assert.equal(JSON.stringify(data), before);
});
test('an unsaved draft does not reach the brief', () => {
  const n = F.saveDraft(F.emptyNotes(), 'RBKC-01', { question: 'half typed' });
  const b = F.brief(data, 'RBKC-01', n); assert.equal(b.saved, false); assert.equal(b.question, data.records[0].question);
});
test('loading a notes backup merges versions and rejects other files', () => {
  const a = F.saveVersion(F.emptyNotes(), 'RBKC-01', { question: 'A' }, '2026-12-28T10:00:00.000Z');
  const b = F.saveVersion(F.emptyNotes(), 'RBKC-01', { question: 'B' }, '2026-12-28T09:00:00.000Z');
  assert.deepEqual(F.noteOf(F.mergeNotes(F.mergeNotes(a, b), b), 'RBKC-01').versions.map(v => v.question), ['B', 'A']);
  assert.throws(() => F.mergeNotes(a, { hello: 1 }), /not a Flood Review Desk notes file/);
});

test('gaps are counted in calendar months and the longest comes first', () => {
  const at = id => F.gapMonths(data, F.recordOf(data, id));
  assert.equal(at('RBKC-06'), 54); assert.equal(at('RBKC-02'), 22); assert.equal(at('RBKC-07'), 1);
  const order = F.longestGapFirst(data).map(r => F.gapMonths(data, r)); assert.deepEqual(order, [...order].sort((a, b) => b - a));
  assert.equal(data.records[0].id, 'RBKC-01', 'sorting must not reorder the evidence file');
});

test('every count on the opening screen must match its quote', () => {
  for (const d of both) assert.equal(d.case.counts.length, 4);
  const wrong = structuredClone(data); wrong.case.counts[0].value = 341; assert.match(F.validate(wrong).join(), /count does not match its quote/);
  const lost = structuredClone(data); lost.case.counts[0].claim = 'NOPE'; assert.match(F.validate(lost).join(), /no claim behind it/);
});
