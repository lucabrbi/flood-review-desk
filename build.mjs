// © 2026 Luca Barbieri (https://github.com/lucabrbi). SPDX-License-Identifier: CPAL-1.0. Keep this credit visible wherever this is used.
// Packs everything into one file that opens offline with a double-click.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import './src/core.js';
const read = f => readFileSync(new URL(f, import.meta.url), 'utf8'), json = f => JSON.stringify(JSON.parse(read(f))).replace(/</g, '\\u003c'), F = globalThis.FRD, esc = t => String(t).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const areas = JSON.parse(read('data/boroughs.json')), has = f => existsSync(new URL(`data/${f}.json`, import.meta.url)), pages = JSON.parse(read('data/page-layouts.json')), errors = [], ids = new Set(); let count = 0;
// Street counts and the ground model are optional, so a new borough can start with its evidence alone.
const all = f => `{${Object.entries(areas).filter(([, a]) => has(f(a))).map(([id, a]) => `"${id}":${json(`data/${f(a)}.json`)}`).join(',')}}`;
for (const [id, a] of Object.entries(areas)) {
  const data = JSON.parse(read(`data/${a}.json`)), streets = has(`streets-${a}`) && JSON.parse(read(`data/streets-${a}.json`)), claims = data.records.flatMap(r => r.claims); count += data.records.length;
  errors.push(...F.validate(data)); if (data.case.id !== id) errors.push(`${a}: case ID should be ${id}`);
  for (const c of claims) { if (ids.has(c.id)) errors.push(`${c.id}: used in more than one place`); ids.add(c.id); if (c.pdfPage && !(c.box && pages[`${c.source}-${c.pdfPage}`])) errors.push(`${c.id}: no outline or page layout. Run tools/locate-quotes.js, then tools/page-layouts.js`); }
  if (!data.credit?.includes('Luca Barbieri')) errors.push(`${a}: the creator credit is missing`);
  if (has(`relief-${a}`) && !streets) errors.push(`${a}: the ground model needs street counts to stand on it`);
  if (streets && !data.sources[streets.source] || streets && streets.streets.some(s => s.count < streets.smallest)) errors.push(`${a}: street counts need a cited source and must leave out streets with fewer than ${streets.smallest}`);
}
if (![read('src/index.html'), read('src/app.js')].every(t => t.includes('Luca Barbieri'))) errors.push('the creator credit is missing');
if (errors.length) { console.error('Not built. Fix these evidence records:\n- ' + errors.join('\n- ')); process.exit(1); }
const parts = { '/*STYLES*/': read('src/styles.css'), '/*DATA*/': all(a => a), '/*PAGES*/': json('data/page-layouts.json'), '/*STREETS*/': all(a => `streets-${a}`), '/*RAIN*/': json('data/rainfall.json'), '<!--RELIEF-->': Object.entries(areas).filter(([, a]) => has(`relief-${a}`)).map(([id, a]) => `<script type="application/json" id="relief-${id}">${json(`data/relief-${a}.json`)}</script>`).join('\n'),
  '<!--AREAS-->': Object.entries(areas).map(([id, a]) => `<a href="#/${id}" data-area="${id}">${esc(JSON.parse(read(`data/${a}.json`)).case.title)}</a>`).join(''),
  '/*CORE*/': read('src/core.js'), '/*MODEL*/': read('src/relief.js'), '/*STORY*/': read('src/story.js'), '/*APP*/': read('src/app.js') };
let html = read('src/index.html'); for (const [k, v] of Object.entries(parts)) html = html.replace(k, () => v);
writeFileSync(new URL('flood-review-desk.html', import.meta.url), html);
// The same evidence as plain spreadsheets, so nobody has to read the code to use it.
const load = f => JSON.parse(read(`data/${f}.json`)), tables = F.openData(Object.values(areas).map(load), Object.fromEntries(Object.entries(areas).filter(([, a]) => has(`streets-${a}`)).map(([id, a]) => [id, load(`streets-${a}`)])));
mkdirSync(new URL('data/open/', import.meta.url), { recursive: true }); for (const [f, t] of Object.entries(tables)) writeFileSync(new URL(`data/open/${f}.csv`, import.meta.url), t);
console.log(`Built flood-review-desk.html (${Math.round(html.length / 1024)} KB, ${count} records)`);
