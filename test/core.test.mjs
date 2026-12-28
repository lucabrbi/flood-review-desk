// © 2026 Luca Barbieri (https://github.com/lucabrbi). SPDX-License-Identifier: CPAL-1.0. Keep this credit visible wherever this is used.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import '../src/core.js';
const F = globalThis.FRD;
const data = JSON.parse(readFileSync(new URL('../data/records.json', import.meta.url), 'utf8'));
const copy = () => structuredClone(data);

function parseCsv(t) { const rows = [[]]; let q = false, c = ''; t = t.replace(/^\ufeff/, '');
  for (let i = 0; i < t.length; i++) { const x = t[i];
    if (q) { if (x === '"' && t[i + 1] === '"') { c += '"'; i++; } else if (x === '"') q = false; else c += x; }
    else if (x === '"') q = true; else if (x === ',') { rows.at(-1).push(c); c = ''; }
    else if (x === '\r' && t[i + 1] === '\n') { rows.at(-1).push(c); c = ''; i++; if (i < t.length - 1) rows.push([]); } else c += x; }
  return rows; }
const table = notes => { const [h, ...r] = parseCsv(F.csv(data, notes)); return r.map(x => Object.fromEntries(h.map((k, i) => [k, x[i]]))); };

test('every published record passes the evidence rules', () => assert.deepEqual(F.validate(data), []));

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
test('gaps use the agreed wording and nothing is called closed', () => {
  for (const r of data.records) {
    assert.match(F.gapText(data, r), /^No later update found in the sources reviewed through 28 December 2026/);
    assert.equal(F.closureText(data, r), 'No source reviewed records this as formally closed.');
  }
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
  assert.equal(at('RBKC-06'), 54); assert.equal(at('RBKC-02'), 22); assert.equal(at('RBKC-07'), 2);
  const order = F.longestGapFirst(data).map(r => F.gapMonths(data, r)); assert.deepEqual(order, [...order].sort((a, b) => b - a));
  assert.equal(data.records[0].id, 'RBKC-01', 'sorting must not reorder the evidence file');
});

test('every count on the opening screen must match its quote', () => {
  assert.equal(data.case.counts.length, 4);
  const wrong = structuredClone(data); wrong.case.counts[0].value = 341; assert.match(F.validate(wrong).join(), /count does not match its quote/);
  const lost = structuredClone(data); lost.case.counts[0].claim = 'NOPE'; assert.match(F.validate(lost).join(), /no claim behind it/);
});
