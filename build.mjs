// © 2026 Luca Barbieri (https://github.com/lucabrbi). SPDX-License-Identifier: CPAL-1.0. Keep this credit visible wherever this is used.
// Packs everything into one file that opens offline with a double-click.
import { readFileSync, writeFileSync } from 'node:fs';
import './src/core.js';
const read = f => readFileSync(new URL(f, import.meta.url), 'utf8'), json = f => JSON.stringify(JSON.parse(read(f))).replace(/</g, '\\u003c'), F = globalThis.FRD;
const areas = { RBKC: 'rbkc', WCC: 'westminster' }, pages = JSON.parse(read('data/page-layouts.json')), errors = [], ids = new Set(); let count = 0;
const all = f => `{${Object.entries(areas).map(([id, a]) => `"${id}":${json(`data/${f(a)}.json`)}`).join(',')}}`;
for (const [id, a] of Object.entries(areas)) {
  const data = JSON.parse(read(`data/${a}.json`)), streets = JSON.parse(read(`data/streets-${a}.json`)), claims = data.records.flatMap(r => r.claims); count += data.records.length;
  errors.push(...F.validate(data)); if (data.case.id !== id) errors.push(`${a}: case ID should be ${id}`);
  for (const c of claims) { if (ids.has(c.id)) errors.push(`${c.id}: used in more than one place`); ids.add(c.id); if (c.pdfPage && !(c.box && pages[`${c.source}-${c.pdfPage}`])) errors.push(`${c.id}: no outline or page layout. Run tools/locate-quotes.js, then tools/page-layouts.js`); }
  if (!data.credit?.includes('Luca Barbieri')) errors.push(`${a}: the creator credit is missing`);
  if (!data.sources[streets.source] || streets.streets.some(s => s.count < streets.smallest)) errors.push(`${a}: street counts need a cited source and must leave out streets with fewer than ${streets.smallest}`);
}
if (![read('src/index.html'), read('src/app.js')].every(t => t.includes('Luca Barbieri'))) errors.push('the creator credit is missing');
if (errors.length) { console.error('Not built. Fix these evidence records:\n- ' + errors.join('\n- ')); process.exit(1); }
const parts = { '/*STYLES*/': read('src/styles.css'), '/*DATA*/': all(a => a), '/*PAGES*/': json('data/page-layouts.json'), '/*STREETS*/': all(a => `streets-${a}`), '/*RAIN*/': json('data/rainfall.json'), '/*RELIEF-RBKC*/': json('data/relief-rbkc.json'), '/*RELIEF-WCC*/': json('data/relief-westminster.json'),
  '/*CORE*/': read('src/core.js'), '/*MODEL*/': read('src/relief.js'), '/*APP*/': read('src/app.js') };
let html = read('src/index.html'); for (const [k, v] of Object.entries(parts)) html = html.replace(k, () => v);
writeFileSync(new URL('flood-review-desk.html', import.meta.url), html);
console.log(`Built flood-review-desk.html (${Math.round(html.length / 1024)} KB, ${count} records)`);
